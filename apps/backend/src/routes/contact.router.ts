import { Router, type Request, type Response } from "express";
import crypto from "node:crypto";
import {
  ContactSubmissionRequestSchema,
  type ContactSubmissionResponse,
} from "@portfolio/shared";
import {
  clearContactIdempotency,
  getOrStoreContactIdempotency,
} from "../conversation-state/state-store.js";
import { resolveClientIp } from "../infra/client-ip.js";
import {
  ContactStorageUnavailableError,
  persistContactLead,
} from "../infra/contact-store.js";
import { ipRateLimiterMiddleware } from "../middleware/rate-limiter.js";

export const contactRouter = Router();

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
    const clientIp = resolveClientIp(req);
    const ipHash = crypto.createHash("sha256").update(clientIp).digest("hex");

    // 2. Deterministic SHA-256 Deduplication Hash via state-store (cross-instance idempotency)
    const dedupHash = crypto
      .createHash("sha256")
      .update(`${ipHash}:${email}:${message.trim()}`)
      .digest("hex");

    const candidateId = `lead_${crypto.randomBytes(6).toString("hex")}`;
    const dedup = await getOrStoreContactIdempotency(dedupHash, candidateId, 300);

    if (dedup.replayed) {
      res.setHeader("X-Idempotent-Replay", "true");
      res.status(200).json({
        success: true,
        id: dedup.id,
        message: "Your message was already received. Opeyemi will respond shortly.",
      });
      return;
    }

    // 3. Authoritative Database Persistence (never fake 200 OK if persistence fails)
    try {
      const saved = await persistContactLead({
        leadId: candidateId,
        name,
        email,
        message,
        persona,
        ipHash,
      });

      const response: ContactSubmissionResponse = {
        success: true,
        id: saved.id,
        message: "Your message has been saved and delivered. Opeyemi will respond within 24 hours.",
      };

      res.setHeader("X-Idempotent-Replay", "false");
      res.status(200).json(response);
    } catch (err) {
      await clearContactIdempotency(dedupHash);
      const reason =
        err instanceof ContactStorageUnavailableError ? err.message : "Unexpected storage failure";
      console.error("[ContactLead] Persistence failed:", reason);
      res.status(503).json({
        success: false,
        error: "CONTACT_STORAGE_UNAVAILABLE",
        message:
          "Message storage is temporarily unavailable. Please use Email Directly so nothing gets lost.",
      });
    }
  }
);
