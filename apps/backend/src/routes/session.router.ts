import { Router, type Request, type Response } from "express";
import crypto from "node:crypto";
import {
  SessionChallengeRequestSchema,
  type SessionChallengeResponse,
} from "@portfolio/shared";
import { consumePowChallenge, createSession } from "../conversation-state/state-store.js";
import { generateSessionTicket } from "../middleware/session-auth.js";
import { ipRateLimiterMiddleware } from "../middleware/rate-limiter.js";
import { resolveClientIp } from "../infra/client-ip.js";

export const sessionRouter = Router();

/**
 * Validates Hashcash SHA-256 Proof-of-Work:
 * 1. Mandatory embedded timestamp freshness (±90s window).
 * 2. Distributed replay ledger via state-store (atomic SET NX EX 120).
 * 3. Verifies difficulty leading hex zeros (3 hex zeros = 12 bits).
 */
async function verifyPoW(
  challenge: string,
  nonce: string,
  difficultyZeros = 3
): Promise<{ valid: boolean; reason?: string }> {
  try {
    // 1. Mandatory time-bounding check
    const timestampMatch = challenge.match(/_(\d{13})(?:$|_)/);
    if (!timestampMatch) {
      return { valid: false, reason: "CHALLENGE_TIMESTAMP_MISSING" };
    }
    const challengeTime = Number(timestampMatch[1]);
    const skew = Math.abs(Date.now() - challengeTime);
    if (!Number.isFinite(challengeTime) || skew > 90000) {
      return { valid: false, reason: "CHALLENGE_EXPIRED" };
    }

    // 2. Cryptographic hash check before consuming replay key
    const candidate = `${challenge}:${nonce}`;
    const hash = crypto.createHash("sha256").update(candidate).digest("hex");
    for (let i = 0; i < difficultyZeros; i++) {
      if (hash.charAt(i) !== "0") {
        return { valid: false, reason: "INSUFFICIENT_DIFFICULTY" };
      }
    }

    // 3. Atomic replay check via state-store
    const newlyConsumed = await consumePowChallenge(candidate, 120);
    if (!newlyConsumed) {
      return { valid: false, reason: "CHALLENGE_ALREADY_CONSUMED" };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: "CRYPTO_VERIFICATION_FAULT" };
  }
}

async function verifyTurnstileToken(token: string, clientIp: string): Promise<boolean> {
  const secret = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY?.trim();
  if (!secret || secret.startsWith("your_")) {
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: clientIp,
    });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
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
    const clientIp = resolveClientIp(req);

    if (!powProof && !turnstileToken) {
      res.status(400).json({ error: "PROOF_OF_WORK_OR_TURNSTILE_REQUIRED" });
      return;
    }

    if (powProof) {
      const check = await verifyPoW(powProof.challenge, powProof.nonce, 3);
      if (!check.valid) {
        res.status(403).json({ error: "INVALID_POW_PROOF", reason: check.reason });
        return;
      }
    } else if (turnstileToken) {
      const ok = await verifyTurnstileToken(turnstileToken, clientIp);
      if (!ok) {
        res.status(403).json({ error: "INVALID_TURNSTILE_TOKEN" });
        return;
      }
    }

    // Provision new authoritative session bounded by Redis/state-store
    const sessionId = `sess_${crypto.randomBytes(8).toString("hex")}`;
    const ttlSec = 1800; // 30 minutes
    await createSession(sessionId, clientIp, 8, ttlSec);

    // Generate HMAC-signed, IP-bound, expiring X-Session-Ticket
    const ticket = generateSessionTicket(sessionId, clientIp);

    const responseData: SessionChallengeResponse = {
      sessionTicket: ticket,
      expiresAt: Math.floor(Date.now() / 1000) + ttlSec,
      creditsRemaining: 8,
    };

    res.status(200).json(responseData);
  }
);
