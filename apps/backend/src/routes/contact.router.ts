import { Router, type Request, type Response } from "express";
import crypto from "node:crypto";
import {
  ContactSubmissionRequestSchema,
  type ContactSubmissionResponse,
} from "@portfolio/shared";
import { ipRateLimiterMiddleware } from "../middleware/rate-limiter.js";

export const contactRouter = Router();

interface CachedSubmission {
  id: string;
  timestamp: number;
}

// In-memory idempotency ledger (5-minute TTL window)
const idempotencyLedger = new Map<string, CachedSubmission>();
const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000;

function cleanExpiredIdempotencyKeys(): void {
  const now = Date.now();
  for (const [key, item] of idempotencyLedger.entries()) {
    if (now - item.timestamp > IDEMPOTENCY_TTL_MS) {
      idempotencyLedger.delete(key);
    }
  }
}

contactRouter.post(
  "/",
  ipRateLimiterMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    // 1. Zod Invariant Parsing
    const parseResult = ContactSubmissionRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        error: "VALIDATION_FAILED",
        details: parseResult.error.flatten(),
      });
      return;
    }

    const { name, email, message, persona } = parseResult.data;
    const forwarded = req.headers["x-forwarded-for"];
    const clientIp = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.ip || "127.0.0.1";

    // 2. Deterministic SHA-256 Deduplication Hash (Idempotency Guard)
    const dedupHash = crypto
      .createHash("sha256")
      .update(`${clientIp}:${email}:${message.trim()}`)
      .digest("hex");

    cleanExpiredIdempotencyKeys();
    const existingSubmission = idempotencyLedger.get(dedupHash);

    if (existingSubmission && Date.now() - existingSubmission.timestamp < IDEMPOTENCY_TTL_MS) {
      res.setHeader("X-Idempotent-Replay", "true");
      res.status(200).json({
        success: true,
        id: existingSubmission.id,
        message: "Your message has been dispatched successfully. Opeyemi will respond shortly.",
      });
      return;
    }

    // 3. New Authoritative Lead Provisioning
    const submissionId = `lead_${crypto.randomBytes(6).toString("hex")}`;
    idempotencyLedger.set(dedupHash, {
      id: submissionId,
      timestamp: Date.now(),
    });

    // Log lead in production audit stream
    console.log(`[ContactLead] Received lead ${submissionId} from ${name} (${email}), perspective: ${persona}, ip: ${clientIp}`);
    console.log(`[ContactLead] Message length: ${message.length} chars (dedupHash: ${dedupHash.slice(0, 12)}...)`);

    const response: ContactSubmissionResponse = {
      success: true,
      id: submissionId,
      message: "Your message has been dispatched successfully. Opeyemi will respond shortly.",
    };

    res.setHeader("X-Idempotent-Replay", "false");
    res.status(200).json(response);
  }
);
