import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import { getSession } from "../conversation-state/state-store.js";
import { resolveClientIp } from "../infra/client-ip.js";

const TICKET_TTL_MS = 30 * 60 * 1000;
const CLOCK_SKEW_MS = 60 * 1000;

function resolveHmacSecret(): string {
  const configured = process.env.SESSION_HMAC_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[SessionAuth] FATAL: SESSION_HMAC_SECRET (>= 16 chars) is required in production."
    );
  }
  console.warn(
    "[SessionAuth] SESSION_HMAC_SECRET unset or short; using dev-only ephemeral secret."
  );
  return crypto.createHash("sha256").update(`dev-ephemeral:${process.pid}`).digest("hex");
}

const HMAC_SECRET = resolveHmacSecret();

export interface AuthenticatedRequest extends Request {
  sessionId?: string;
  clientIp?: string;
  isSessionDegraded?: boolean;
}

export function generateSessionTicket(
  sessionId: string,
  ip: string,
  issuedAtMs: number = Date.now()
): string {
  const payload = `${sessionId}|${ip}|${issuedAtMs}`;
  const signature = crypto.createHmac("sha256", HMAC_SECRET).update(payload).digest("hex");
  return Buffer.from(`${payload}|${signature}`, "utf8").toString("base64");
}

export function verifySessionTicket(
  ticket: string,
  expectedIp?: string,
  nowMs: number = Date.now()
): { sessionId: string; ip: string; issuedAtMs: number } | null {
  try {
    const decoded = Buffer.from(ticket, "base64").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 4) return null;

    const [sessionId, ip, timestampRaw, signature] = parts;
    if (!sessionId || !ip || !timestampRaw || !signature) return null;

    const issuedAtMs = Number(timestampRaw);
    if (!Number.isFinite(issuedAtMs) || issuedAtMs <= 0) return null;

    // Enforce ticket TTL & future clock-skew bound
    const ageMs = nowMs - issuedAtMs;
    if (ageMs > TICKET_TTL_MS || ageMs < -CLOCK_SKEW_MS) return null;

    // Enforce IP binding when provided
    if (expectedIp && ip !== expectedIp) return null;

    const expectedSig = crypto
      .createHmac("sha256", HMAC_SECRET)
      .update(`${sessionId}|${ip}|${timestampRaw}`)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.byteLength !== expectedBuf.byteLength) return null;

    if (crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return { sessionId, ip, issuedAtMs };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Fail-closed Session Authentication Middleware.
 * Requires a valid, non-expired, IP-bound X-Session-Ticket backed by an active session.
 */
export async function sessionAuthMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const clientIp = resolveClientIp(req);
  req.clientIp = clientIp;

  const ticketHeader = req.headers["x-session-ticket"];
  if (typeof ticketHeader !== "string" || !ticketHeader.trim()) {
    res.status(401).json({
      error: "SESSION_TICKET_REQUIRED",
      message: "A verified session ticket is required to access this endpoint.",
    });
    return;
  }

  const verified = verifySessionTicket(ticketHeader.trim(), clientIp);
  if (!verified) {
    res.status(401).json({
      error: "INVALID_SESSION_TICKET",
      message: "Session ticket is invalid, expired, or bound to a different address.",
    });
    return;
  }

  const session = await getSession(verified.sessionId);
  if (!session || session.ip !== clientIp) {
    res.status(401).json({
      error: "SESSION_EXPIRED",
      message: "Session has expired or could not be found. Please request a new challenge.",
    });
    return;
  }

  req.sessionId = session.sessionId;
  req.isSessionDegraded = session.isDegraded;
  next();
}
