import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import { getSession, createSession } from "../conversation-state/state-store.js";

const HMAC_SECRET = process.env.SESSION_HMAC_SECRET || "fallback_32_byte_secret_key_prod_auth";

export interface AuthenticatedRequest extends Request {
  sessionId?: string;
  clientIp?: string;
  isSessionDegraded?: boolean;
}

export function generateSessionTicket(sessionId: string, ip: string): string {
  const payload = `${sessionId}:${ip}:${Date.now()}`;
  const signature = crypto.createHmac("sha256", HMAC_SECRET).update(payload).digest("hex");
  return Buffer.from(`${payload}:${signature}`).toString("base64");
}

export function verifySessionTicket(ticket: string): { sessionId: string; ip: string } | null {
  try {
    const decoded = Buffer.from(ticket, "base64").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return null;

    const [sessionId, ip, timestamp, signature] = parts;
    const expectedSig = crypto
      .createHmac("sha256", HMAC_SECRET)
      .update(`${sessionId}:${ip}:${timestamp}`)
      .digest("hex");

    if (crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
      return { sessionId, ip };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Session Authentication Middleware
 */
export async function sessionAuthMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const forwarded = req.headers["x-forwarded-for"];
  const clientIp = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.ip || "127.0.0.1";
  req.clientIp = clientIp;

  const ticketHeader = req.headers["x-session-ticket"];

  if (typeof ticketHeader === "string") {
    const verified = verifySessionTicket(ticketHeader);
    if (verified) {
      const session = await getSession(verified.sessionId);
      if (session) {
        req.sessionId = session.sessionId;
        req.isSessionDegraded = session.isDegraded;
        next();
        return;
      }
    }
  }

  // Fallback: Provision an ephemeral session for visitor
  const ephemeralId = `sess_${crypto.randomBytes(8).toString("hex")}`;
  await createSession(ephemeralId, clientIp);
  req.sessionId = ephemeralId;
  req.isSessionDegraded = false;

  next();
}
