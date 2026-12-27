import type { Request, Response, NextFunction } from "express";
import { recordIpHit } from "../conversation-state/state-store.js";

/**
 * Sliding Window IP Rate Limiter Middleware
 * Consumes authoritative state store facade exclusively.
 */
export async function ipRateLimiterMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const forwarded = req.headers["x-forwarded-for"];
  const clientIp = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.ip || "127.0.0.1";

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
