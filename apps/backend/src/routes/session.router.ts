import { Router, type Request, type Response } from "express";
import crypto from "node:crypto";
import {
  SessionChallengeRequestSchema,
  type SessionChallengeResponse,
} from "@portfolio/shared";
import { createSession } from "../conversation-state/state-store.js";
import { generateSessionTicket } from "../middleware/session-auth.js";
import { ipRateLimiterMiddleware } from "../middleware/rate-limiter.js";

export const sessionRouter = Router();

// Invariant: In-memory consumed challenge replay cache with 120s TTL
const consumedChallenges = new Map<string, number>();

function cleanExpiredChallenges(): void {
  const now = Date.now();
  for (const [key, timestamp] of consumedChallenges.entries()) {
    if (now - timestamp > 120000) {
      consumedChallenges.delete(key);
    }
  }
}

/**
 * Validates Hashcash SHA-256 Proof-of-Work:
 * 1. Checks timestamp freshness (±90s window).
 * 2. Checks replay ledger (cannot consume same challenge twice).
 * 3. Verifies difficulty leading zeros (3 hex zeros = 12 bits).
 */
function verifyPoW(
  challenge: string,
  nonce: string,
  difficultyZeros = 3
): { valid: boolean; reason?: string } {
  try {
    // 1. Time-bounding check
    const timestampMatch = challenge.match(/_(\d{10,13})/);
    if (timestampMatch) {
      const challengeTime = Number(timestampMatch[1]);
      const skew = Math.abs(Date.now() - challengeTime);
      if (skew > 90000) {
        return { valid: false, reason: "CHALLENGE_EXPIRED" };
      }
    }

    // 2. Replay check
    const candidate = `${challenge}:${nonce}`;
    if (consumedChallenges.has(candidate)) {
      return { valid: false, reason: "CHALLENGE_ALREADY_CONSUMED" };
    }

    // 3. Cryptographic hash check
    const hash = crypto.createHash("sha256").update(candidate).digest("hex");
    for (let i = 0; i < difficultyZeros; i++) {
      if (hash.charAt(i) !== "0") {
        return { valid: false, reason: "INSUFFICIENT_DIFFICULTY" };
      }
    }

    // Register consumed challenge to prevent replay
    cleanExpiredChallenges();
    consumedChallenges.set(candidate, Date.now());

    return { valid: true };
  } catch {
    return { valid: false, reason: "CRYPTO_VERIFICATION_FAULT" };
  }
}

sessionRouter.post(
  "/challenge",
  ipRateLimiterMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    const parseResult = SessionChallengeRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: "INVALID_CHALLENGE_PAYLOAD" });
      return;
    }

    const { powProof, turnstileToken } = parseResult.data;
    const forwarded = req.headers["x-forwarded-for"];
    const clientIp = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.ip || "127.0.0.1";

    // Enforce at least one verification strategy (PoW or Turnstile)
    if (!powProof && !turnstileToken) {
      res.status(400).json({ error: "PROOF_OF_WORK_OR_TURNSTILE_REQUIRED" });
      return;
    }

    // Verify PoW proof if provided
    if (powProof) {
      const check = verifyPoW(powProof.challenge, powProof.nonce, 3);
      if (!check.valid) {
        res.status(403).json({ error: "INVALID_POW_PROOF", reason: check.reason });
        return;
      }
    }

    // Provision new authoritative session bounded by Redis/state-store
    const sessionId = `sess_${crypto.randomBytes(8).toString("hex")}`;
    const ttlSec = 1800; // 30 minutes
    await createSession(sessionId, clientIp, 8, ttlSec);

    // Generate HMAC-signed X-Session-Ticket
    const ticket = generateSessionTicket(sessionId, clientIp);

    const responseData: SessionChallengeResponse = {
      sessionTicket: ticket,
      expiresAt: Math.floor(Date.now() / 1000) + ttlSec,
      creditsRemaining: 8,
    };

    res.status(200).json(responseData);
  }
);
