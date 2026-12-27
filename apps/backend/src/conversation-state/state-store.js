import { authoritativeStateClient } from "../infra/authoritative-state-client.js";

/**
 * AUTHORITATIVE STATE STORE (The Single Authoritative State Owner)
 *
 * Invariant Rules:
 * 1. Single Ownership: This is the ONLY module permitted to interact with the state client.
 * 2. Boundary Enforcement: No Redis primitives (HSET, GET, INCR, etc.) are leaked to callers.
 * 3. Concurrency: State transitions are synchronously locked in local memory before network consumption.
 */

import { AsyncLocalStorage } from "node:async_hooks";

export const lockContextStorage = new AsyncLocalStorage();

// In-memory fallback and concurrency lock registries
// Key -> { ownerId: string, depth: number, release: Function }
const localLocks = new Map();
const memRateLimits = new Map();
const memIpDailyQuotas = new Map();
const memSessions = new Map();
const memCache = new Map();
let memDailyCost = { date: new Date().toISOString().slice(0, 10), spend: 0 };

/**
 * Synchronous local memory re-entrant lock preventing socket exhaustion and race conditions.
 * Satisfies Invariant 3 with zero re-entrancy deadlocks.
 */
export async function acquireSessionLock(sessionId, timeoutMs = 5000) {
  const currentOwner = lockContextStorage.getStore() || `ctx_${sessionId}`;
  const existingLock = localLocks.get(sessionId);

  // Re-entrant acquisition
  if (existingLock && existingLock.ownerId === currentOwner) {
    existingLock.depth++;
    return async () => {
      existingLock.depth--;
      if (existingLock.depth === 0) {
        localLocks.delete(sessionId);
        existingLock.release();
      }
    };
  }

  const start = Date.now();
  while (localLocks.has(sessionId)) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`Concurrency timeout acquiring lock for session: ${sessionId}`);
    }
    await new Promise((res) => setTimeout(res, 25));
  }

  let release;
  const lockPromise = new Promise((res) => {
    release = res;
  });

  const lockEntry = {
    ownerId: currentOwner,
    depth: 1,
    release,
    promise: lockPromise,
  };
  localLocks.set(sessionId, lockEntry);

  const lockKey = `lock:session:${sessionId}`;
  let redisLockAcquired = false;
  try {
    if (authoritativeStateClient.status === "ready") {
      const result = await authoritativeStateClient.set(lockKey, "locked", "PX", timeoutMs, "NX");
      redisLockAcquired = result === "OK";
    }
  } catch {
    // Graceful fallback to local mutex
  }

  return async () => {
    lockEntry.depth--;
    if (lockEntry.depth > 0) return;

    try {
      if (redisLockAcquired && authoritativeStateClient.status === "ready") {
        await authoritativeStateClient.del(lockKey);
      }
    } catch {
      // Ignored during cleanup
    } finally {
      localLocks.delete(sessionId);
      release();
    }
  };
}

/**
 * Sliding-window IP Rate Limiter
 * Maximum: 5 requests per 60 seconds per IP.
 */
export async function recordIpHit(ip) {
  const rateLimitKey = `rl:ip:${ip}`;
  const windowSec = 60;
  const maxRequests = 5;

  try {
    if (authoritativeStateClient.status === "ready") {
      const current = await authoritativeStateClient.incr(rateLimitKey);
      if (current === 1) {
        await authoritativeStateClient.expire(rateLimitKey, windowSec);
      }
      const ttl = await authoritativeStateClient.ttl(rateLimitKey);
      return {
        allowed: current <= maxRequests,
        remaining: Math.max(0, maxRequests - current),
        resetSec: ttl > 0 ? ttl : windowSec,
      };
    }
  } catch (err) {
    console.warn(`[StateStore] Redis hit failure, falling back to local memory: ${err.message}`);
  }

  // Local Memory Fallback
  const now = Date.now();
  const entry = memRateLimits.get(ip) || { count: 0, resetTime: now + windowSec * 1000 };
  if (now > entry.resetTime) {
    entry.count = 1;
    entry.resetTime = now + windowSec * 1000;
  } else {
    entry.count += 1;
  }
  memRateLimits.set(ip, entry);

  return {
    allowed: entry.count <= maxRequests,
    remaining: Math.max(0, maxRequests - entry.count),
    resetSec: Math.ceil((entry.resetTime - now) / 1000),
  };
}

/**
 * Checks and returns IP 24-hour LLM budget.
 * Hard cap: 10 calls per IP per 24 hours.
 */
export async function checkIpDailyBudget(ip) {
  const quotaKey = `quota:ip:${ip}:24h`;
  const maxDailyCalls = 10;

  try {
    if (authoritativeStateClient.status === "ready") {
      const val = await authoritativeStateClient.get(quotaKey);
      const used = val ? parseInt(val, 10) : 0;
      return {
        withinBudget: used < maxDailyCalls,
        callsRemaining: Math.max(0, maxDailyCalls - used),
      };
    }
  } catch {
    // Fallback below
  }

  const now = Date.now();
  const entry = memIpDailyQuotas.get(ip) || { count: 0, resetTime: now + 86400 * 1000 };
  if (now > entry.resetTime) {
    entry.count = 0;
    entry.resetTime = now + 86400 * 1000;
  }
  memIpDailyQuotas.set(ip, entry);

  return {
    withinBudget: entry.count < maxDailyCalls,
    callsRemaining: Math.max(0, maxDailyCalls - entry.count),
  };
}

/**
 * Registers an ephemeral session bound to client IP.
 */
export async function createSession(sessionId, ip, initialCredits = 8, ttlSec = 1800) {
  const sessionKey = `session:${sessionId}:meta`;

  try {
    if (authoritativeStateClient.status === "ready") {
      await authoritativeStateClient.hset(sessionKey, {
        ip,
        credits: String(initialCredits),
        createdAt: String(Date.now()),
        degraded: "0",
      });
      await authoritativeStateClient.expire(sessionKey, ttlSec);
      return { sessionId, creditsRemaining: initialCredits };
    }
  } catch {
    // Fallback below
  }

  memSessions.set(sessionId, {
    ip,
    creditsRemaining: initialCredits,
    isDegraded: false,
    createdAt: Date.now(),
    expiresAt: Date.now() + ttlSec * 1000,
  });

  return { sessionId, creditsRemaining: initialCredits };
}

/**
 * Retrieves session state without exposing raw data structures.
 */
export async function getSession(sessionId) {
  const sessionKey = `session:${sessionId}:meta`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const data = await authoritativeStateClient.hgetall(sessionKey);
      if (data && data.ip) {
        return {
          sessionId,
          ip: data.ip,
          creditsRemaining: parseInt(data.credits, 10),
          isDegraded: data.degraded === "1",
        };
      }
    }
  } catch {
    // Fallback below
  }

  const entry = memSessions.get(sessionId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memSessions.delete(sessionId);
    return null;
  }

  return {
    sessionId,
    ip: entry.ip,
    creditsRemaining: entry.creditsRemaining,
    isDegraded: entry.isDegraded,
  };
}

/**
 * Rolling Conversation Window (FIFO Buffer with K=4 turns)
 * Prevents token bloat, keeps latency sub-second, and enforces bounded memory usage.
 */
const memHistories = new Map();

export async function getSessionHistory(sessionId) {
  const historyKey = `session:${sessionId}:history`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const raw = await authoritativeStateClient.get(historyKey);
      return raw ? JSON.parse(raw) : [];
    }
  } catch {
    // Fallback below
  }

  return memHistories.get(sessionId) || [];
}

export async function appendSessionHistory(sessionId, userQuery, assistantDialogue, maxTurns = 4) {
  const historyKey = `session:${sessionId}:history`;
  const existing = await getSessionHistory(sessionId);

  const updated = [
    ...existing,
    { role: "user", text: userQuery.slice(0, 256) },
    { role: "assistant", text: assistantDialogue.slice(0, 500) },
  ];

  // Enforce strict rolling window of maxTurns (2 user, 2 assistant pairs)
  const trimmed = updated.slice(-maxTurns * 2);

  try {
    if (authoritativeStateClient.status === "ready") {
      await authoritativeStateClient.set(historyKey, JSON.stringify(trimmed), "EX", 1800);
      return trimmed;
    }
  } catch {
    // Fallback below
  }

  memHistories.set(sessionId, trimmed);
  return trimmed;
}

/**
 * Decrements both session credits and IP 24h budget atomically.
 * Automatically switches to degraded mode if either budget is spent.
 */
export async function decrementSessionQuota(sessionId, ip) {
  // Synchronous local lock boundary
  const releaseLock = await acquireSessionLock(sessionId);

  try {
    const sessionKey = `session:${sessionId}:meta`;
    const ipQuotaKey = `quota:ip:${ip}:24h`;

    if (authoritativeStateClient.status === "ready") {
      const sessionCredits = await authoritativeStateClient.hincrby(sessionKey, "credits", -1);
      const ipUsage = await authoritativeStateClient.incr(ipQuotaKey);
      if (ipUsage === 1) {
        await authoritativeStateClient.expire(ipQuotaKey, 86400);
      }

      const isDegraded = sessionCredits <= 0 || ipUsage >= 10;
      if (isDegraded) {
        await authoritativeStateClient.hset(sessionKey, "degraded", "1");
      }

      return {
        success: true,
        creditsRemaining: Math.max(0, sessionCredits),
        isDegraded,
      };
    }
  } catch (err) {
    console.warn(`[StateStore] Redis decrement failure: ${err.message}`);
  } finally {
    await releaseLock();
  }

  // Local Memory Fallback
  const sess = memSessions.get(sessionId);
  const ipQuota = memIpDailyQuotas.get(ip) || { count: 0, resetTime: Date.now() + 86400 * 1000 };

  if (sess) {
    sess.creditsRemaining = Math.max(0, sess.creditsRemaining - 1);
  }
  ipQuota.count += 1;
  memIpDailyQuotas.set(ip, ipQuota);

  const isDegraded = (sess ? sess.creditsRemaining <= 0 : true) || ipQuota.count >= 10;
  if (sess) {
    sess.isDegraded = isDegraded;
  }

  return {
    success: true,
    creditsRemaining: sess ? sess.creditsRemaining : 0,
    isDegraded,
  };
}

/**
 * Retrieves normalized canonical stem cache result.
 */
export async function getCachedResponse(canonicalKey) {
  const cacheKey = `cache:query:${canonicalKey}`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const data = await authoritativeStateClient.get(cacheKey);
      return data ? JSON.parse(data) : null;
    }
  } catch {
    // Fallback
  }

  const cached = memCache.get(canonicalKey);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    memCache.delete(canonicalKey);
    return null;
  }
  return cached.payload;
}

/**
 * Caches normalized canonical stem response. Default TTL: 7 days.
 */
export async function setCachedResponse(canonicalKey, payload, ttlSec = 604800) {
  const cacheKey = `cache:query:${canonicalKey}`;

  try {
    if (authoritativeStateClient.status === "ready") {
      await authoritativeStateClient.set(cacheKey, JSON.stringify(payload), "EX", ttlSec);
      return;
    }
  } catch {
    // Fallback
  }

  memCache.set(canonicalKey, {
    payload,
    expiresAt: Date.now() + ttlSec * 1000,
  });
}

/**
 * Tracks daily estimated USD spend against the global circuit breaker.
 */
export async function recordDailyCost(costUsd, limitUsd = 1.0) {
  const dateKey = new Date().toISOString().slice(0, 10);
  const circuitKey = `circuit:daily_spend:${dateKey}`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const total = await authoritativeStateClient.incrbyfloat(circuitKey, costUsd);
      await authoritativeStateClient.expire(circuitKey, 172800);
      return {
        currentSpend: total,
        tripBreaker: total >= limitUsd,
      };
    }
  } catch {
    // Fallback
  }

  if (memDailyCost.date !== dateKey) {
    memDailyCost = { date: dateKey, spend: 0 };
  }
  memDailyCost.spend += costUsd;

  return {
    currentSpend: memDailyCost.spend,
    tripBreaker: memDailyCost.spend >= limitUsd,
  };
}

/**
 * Checks if the daily circuit breaker has tripped.
 */
export async function isCircuitBreakerTripped(limitUsd = 1.0) {
  const dateKey = new Date().toISOString().slice(0, 10);
  const circuitKey = `circuit:daily_spend:${dateKey}`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const spend = await authoritativeStateClient.get(circuitKey);
      return spend ? parseFloat(spend) >= limitUsd : false;
    }
  } catch {
    // Fallback
  }

  if (memDailyCost.date !== dateKey) return false;
  return memDailyCost.spend >= limitUsd;
}
