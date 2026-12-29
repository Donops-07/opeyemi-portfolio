import type { Request } from "express";

/**
 * Resolves the authoritative client IP using Express's `trust proxy` configuration.
 * Never trusts raw spoofable `X-Forwarded-For` headers directly.
 */
export function resolveClientIp(req: Request): string {
  const raw = req.ip || req.socket?.remoteAddress || "127.0.0.1";
  // Strip IPv6-mapped IPv4 prefix if present for consistent keying
  return raw.startsWith("::ffff:") ? raw.slice(7) : raw;
}
