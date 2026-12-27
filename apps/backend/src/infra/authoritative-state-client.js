import { Redis } from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";

/**
 * Authoritative State Client (Upstash / TLS Redis Connection)
 * BOUNDARY INVARIANT: Only src/conversation-state/state-store.js is permitted to import this client.
 */
export const authoritativeStateClient = new Redis(redisUrl, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableReadyCheck: false,
  retryStrategy(times) {
    if (times > 3) return null;
    return Math.min(times * 100, 2000);
  },
});

authoritativeStateClient.on("error", (err) => {
  // Invariant error logging: Quarantined to infra tier
  if (process.env.NODE_ENV !== "test") {
    console.warn(`[AuthoritativeStateClient] Upstash Redis link warning: ${err.message}`);
  }
});
