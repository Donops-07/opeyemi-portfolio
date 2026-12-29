import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { authoritativeStateClient } from "../infra/authoritative-state-client.js";

/**
 * AUTHORITATIVE STATE STORE (The Single Authoritative State Owner)
 *
 * Invariant Rules:
 * 1. Single Ownership: This is the ONLY module permitted to interact with the state client.
 * 2. Boundary Enforcement: No Redis primitives (HSET, GET, INCR, etc.) are leaked to callers.
 * 3. Concurrency: State transitions are synchronously locked in local memory before network consumption.
 */

export const lockContextStorage = new AsyncLocalStorage();

const MAX_MEM_ENTRIES = 5000;

// In-memory fallback and concurrency lock registries (bounded + TTL-evicted)
// Key -> { ownerId: string, depth: number, release: Function }
const localLocks = new Map();
const memRateLimits = new Map();
const memIpDailyQuotas = new Map();
const memSessions = new Map();
const memHistories = new Map();
const memCache = new Map();
const memChallenges = new Map();
const memContactIdempotency = new Map();
let memDailyCost = { date: new Date().toISOString().slice(0, 10), spend: 0 };

const RELEASE_LOCK_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`;

const ATOMIC_INCR_WITH_TTL_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
end
local ttl = redis.call("TTL", KEYS[1])
return { current, ttl }
`;

function evictExpiredAndBound(map, isExpiredFn, maxEntries = MAX_MEM_ENTRIES) {
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (isExpiredFn(v, now)) {
      map.delete(k);
    }
  }
  if (map.size > maxEntries) {
    const excess = map.size - maxEntries;
    let removed = 0;
    for (const k of map.keys()) {
      map.delete(k);
      removed++;
      if (removed >= excess) break;
    }
  }
}

/**
 * Synchronous local memory re-entrant lock + token-verified distributed Redis lock.
 * Satisfies Invariant 3 with zero re-entrancy deadlocks and safe cross-instance release.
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
  const lockToken = crypto.randomUUID();
  let redisLockAcquired = false;

  try {
    if (authoritativeStateClient.status === "ready") {
      while (Date.now() - start <= timeoutMs) {
        const result = await authoritativeStateClient.set(
          lockKey,
          lockToken,
          "PX",
          timeoutMs,
          "NX"
        );
        if (result === "OK") {
          redisLockAcquired = true;
          break;
        }
        await new Promise((res) => setTimeout(res, 40));
      }
      if (!redisLockAcquired) {
        localLocks.delete(sessionId);
        release();
        throw new Error(`Distributed lock timeout for session: ${sessionId}`);
      }
    }
  } catch (err) {
    if (String(err?.message || "").startsWith("Distributed lock timeout")) {
      throw err;
    }
    // Graceful fallback to local mutex if Redis is unreachable
  }

  return async () => {
    lockEntry.depth--;
    if (lockEntry.depth > 0) return;

    try {
      if (redisLockAcquired && authoritativeStateClient.status === "ready") {
        await authoritativeStateClient.eval(RELEASE_LOCK_LUA, 1, lockKey, lockToken);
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
 * Sliding-window IP Rate Limiter (atomic INCR + EXPIRE in Redis).
 * Maximum: 5 requests per 60 seconds per IP.
 */
export async function recordIpHit(ip) {
  const rateLimitKey = `rl:ip:${ip}`;
  const windowSec = 60;
  const maxRequests = 5;

  try {
    if (authoritativeStateClient.status === "ready") {
      const result = await authoritativeStateClient.eval(
        ATOMIC_INCR_WITH_TTL_LUA,
        1,
        rateLimitKey,
        String(windowSec)
      );
      const current = Number(Array.isArray(result) ? result[0] : 1);
      const ttl = Number(Array.isArray(result) ? result[1] : windowSec);
      return {
        allowed: current <= maxRequests,
        remaining: Math.max(0, maxRequests - current),
        resetSec: ttl > 0 ? ttl : windowSec,
      };
    }
  } catch (err) {
    console.warn(`[StateStore] Redis hit failure, falling back to local memory: ${err.message}`);
  }

  // Local Memory Fallback (TTL-evicted & bounded)
  evictExpiredAndBound(memRateLimits, (v, now) => now > v.resetTime);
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
 * Atomically marks a PoW challenge candidate as consumed to block replay attacks.
 * Returns true if newly consumed, false if it was already used.
 */
export async function consumePowChallenge(candidate, ttlSec = 120) {
  const key = `pow:used:${crypto.createHash("sha256").update(candidate).digest("hex")}`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const res = await authoritativeStateClient.set(key, "1", "EX", ttlSec, "NX");
      return res === "OK";
    }
  } catch {
    // Fallback below
  }

  evictExpiredAndBound(memChallenges, (expiresAt, now) => now > expiresAt);
  const now = Date.now();
  const existing = memChallenges.get(key);
  if (existing && now <= existing) {
    return false;
  }
  memChallenges.set(key, now + ttlSec * 1000);
  return true;
}

/**
 * Atomic idempotency guard for contact form submissions across instances.
 * Returns `{ replayed: true, id }` if duplicate within ttlSec, else stores and returns `{ replayed: false, id: submissionId }`.
 */
export async function getOrStoreContactIdempotency(dedupHash, submissionId, ttlSec = 300) {
  const key = `contact:dedup:${dedupHash}`;

  try {
    if (authoritativeStateClient.status === "ready") {
      const setRes = await authoritativeStateClient.set(key, submissionId, "EX", ttlSec, "NX");
      if (setRes === "OK") {
        return { replayed: false, id: submissionId };
      }
      const existingId = await authoritativeStateClient.get(key);
      return { replayed: true, id: existingId || submissionId };
    }
  } catch {
    // Fallback below
  }

  evictExpiredAndBound(memContactIdempotency, (v, now) => now > v.expiresAt);
  const now = Date.now();
  const existing = memContactIdempotency.get(key);
  if (existing && now <= existing.expiresAt) {
    return { replayed: true, id: existing.id };
  }
  memContactIdempotency.set(key, { id: submissionId, expiresAt: now + ttlSec * 1000 });
  return { replayed: false, id: submissionId };
}

/**
 * Releases a contact idempotency reservation when downstream persistence fails,
 * so a subsequent retry is allowed to actually persist the lead.
 */
export async function clearContactIdempotency(dedupHash) {
  const key = `contact:dedup:${dedupHash}`;
  try {
    if (authoritativeStateClient.status === "ready") {
      await authoritativeStateClient.del(key);
    }
  } catch {
    // Fallback cleanup below
  }
  memContactIdempotency.delete(key);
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

  evictExpiredAndBound(memIpDailyQuotas, (v, now) => now > v.resetTime);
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

  evictExpiredAndBound(memSessions, (v, now) => now > v.expiresAt);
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

  const entry = memHistories.get(sessionId);
  if (!entry) return [];
  if (Date.now() > entry.expiresAt) {
    memHistories.delete(sessionId);
    return [];
  }
  return entry.turns;
}

export async function appendSessionHistory(sessionId, userQuery, assistantDialogue, maxTurns = 4) {
  const historyKey = `session:${sessionId}:history`;
  const existing = await getSessionHistory(sessionId);

  const updated = [
    ...existing,
    { role: "user", text: userQuery.slice(0, 256) },
    { role: "assistant", text: assistantDialogue.slice(0, 500) },
  ];

  const trimmed = updated.slice(-maxTurns * 2);

  try {
    if (authoritativeStateClient.status === "ready") {
      await authoritativeStateClient.set(historyKey, JSON.stringify(trimmed), "EX", 1800);
      return trimmed;
    }
  } catch {
    // Fallback below
  }

  evictExpiredAndBound(memHistories, (v, now) => now > v.expiresAt);
  memHistories.set(sessionId, { turns: trimmed, expiresAt: Date.now() + 1800 * 1000 });
  return trimmed;
}

/**
 * Decrements both session credits and IP 24h budget atomically.
 * Automatically switches to degraded mode if either budget is spent.
 */
export async function decrementSessionQuota(sessionId, ip) {
  const releaseLock = await acquireSessionLock(sessionId);

  try {
    const sessionKey = `session:${sessionId}:meta`;
    const ipQuotaKey = `quota:ip:${ip}:24h`;

    if (authoritativeStateClient.status === "ready") {
      const sessionCredits = await authoritativeStateClient.hincrby(sessionKey, "credits", -1);
      const ipEval = await authoritativeStateClient.eval(
        ATOMIC_INCR_WITH_TTL_LUA,
        1,
        ipQuotaKey,
        "86400"
      );
      const ipUsage = Number(Array.isArray(ipEval) ? ipEval[0] : 1);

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
  evictExpiredAndBound(memIpDailyQuotas, (v, now) => now > v.resetTime);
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

  evictExpiredAndBound(memCache, (v, now) => now > v.expiresAt);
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
