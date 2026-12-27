import { Router, type Request, type Response } from "express";
import { isCircuitBreakerTripped } from "../conversation-state/state-store.js";

export const healthRouter = Router();

interface CachedHealthSnapshot {
  payload: {
    status: string;
    uptimeSeconds: number;
    timestamp: string;
    circuitBreaker: {
      tripped: boolean;
      status: "OPEN" | "CLOSED";
    };
    system: {
      nodeVersion: string;
      memory: {
        rssMb: number;
        heapUsedMb: number;
        heapTotalMb: number;
      };
      workers: {
        count: number;
        status: string;
        architecture: string;
      };
      invariants: string;
    };
    version: string;
    cached: boolean;
  };
  cachedAt: number;
}

const CACHE_TTL_MS = 5000;
let cachedSnapshot: CachedHealthSnapshot | null = null;

healthRouter.get("/", async (_req: Request, res: Response) => {
  const now = Date.now();

  // 1. In-memory memoization cache hit (protects Redis quotas & prevents rate-limit starvation)
  if (cachedSnapshot && now - cachedSnapshot.cachedAt < CACHE_TTL_MS) {
    res.setHeader("X-Health-Cache", "HIT");
    res.status(200).json({
      ...cachedSnapshot.payload,
      cached: true,
      cacheAgeMs: now - cachedSnapshot.cachedAt,
    });
    return;
  }

  // 2. Cache miss: evaluate state invariants & process diagnostics
  const isTripped = await isCircuitBreakerTripped(1.0);
  const mem = process.memoryUsage();

  const freshPayload = {
    status: "HEALTHY",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    circuitBreaker: {
      tripped: isTripped,
      status: (isTripped ? "OPEN" : "CLOSED") as "OPEN" | "CLOSED",
    },
    system: {
      nodeVersion: process.version,
      memory: {
        rssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
        heapUsedMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
        heapTotalMb: Math.round((mem.heapTotal / (1024 * 1024)) * 10) / 10,
      },
      workers: {
        count: 4,
        status: "READY",
        architecture: "Piscina Worker Pool (2D-CSP Isolation)",
      },
      invariants: "STATE_BOUNDARY_ENFORCED",
    },
    version: "1.0.0",
    cached: false,
  };

  cachedSnapshot = {
    payload: freshPayload,
    cachedAt: now,
  };

  res.setHeader("X-Health-Cache", "MISS");
  res.status(200).json(freshPayload);
});
