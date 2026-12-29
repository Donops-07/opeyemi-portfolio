import type { Request, Response, NextFunction } from "express";
import { recordIpHit } from "../conversation-state/state-store.js";
import { resolveClientIp } from "../infra/client-ip.js";

/**
 * Sliding Window IP Rate Limiter Middleware
 * Consumes authoritative state store facade exclusively.
 */
export async function ipRateLimiterMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const clientIp = resolveClientIp(req);

  try {
    const result = await recordIpHit(clientIp);

    res.setHeader("X-RateLimit-Remaining", result.remaining);
    res.setHeader("X-RateLimit-Reset", result.resetSec);

    if (!result.allowed) {
      res.setHeader("Retry-After", result.resetSec);
      res.status(429).json({
        error: "TOO_MANY_REQUESTS",
        message: "Rate limit exceeded (5 requests per minute). Please try again shortly.",
        resetSec: result.resetSec,
      });
      return;
    }

    next();
  } catch (err) {
    console.warn("[RateLimiter] Exception caught in rate limiter, passing through:", err);
    next();
  }
}
