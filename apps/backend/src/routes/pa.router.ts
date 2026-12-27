import { Router, type Response } from "express";
import {
  PAInteractionRequestSchema,
  PROFILE_CACHE_VERSION,
  canonicalizeQuery,
  type PAInteractionResponse,
} from "@portfolio/shared";
import { ipRateLimiterMiddleware } from "../middleware/rate-limiter.js";
import {
  sessionAuthMiddleware,
  type AuthenticatedRequest,
} from "../middleware/session-auth.js";
import {
  checkIpDailyBudget,
  decrementSessionQuota,
  getCachedResponse,
  setCachedResponse,
  acquireSessionLock,
  recordDailyCost,
  isCircuitBreakerTripped,
  getSessionHistory,
  appendSessionHistory,
  lockContextStorage,
  getSession,
} from "../conversation-state/state-store.js";
import { generatePAInteraction } from "../infra/gemini-client.js";

export const paRouter = Router();

/**
 * POST /api/v1/pa/interaction
 * Main PA Interaction & Autonomous Navigation Gateway
 */
paRouter.post(
  "/interaction",
  ipRateLimiterMiddleware,
  sessionAuthMiddleware,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    // 1. Zod Invariant Parsing
    const parseResult = PAInteractionRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        error: "INVALID_REQUEST_PAYLOAD",
        details: parseResult.error.flatten(),
      });
      return;
    }

    const { query, persona, currentRoute } = parseResult.data;
    const sessionId = req.sessionId || "sess_anonymous";
    const clientIp = req.clientIp || "127.0.0.1";

    // 2. Budget & Circuit Breaker Check
    const [ipBudget, isBreakerOpen] = await Promise.all([
      checkIpDailyBudget(clientIp),
      isCircuitBreakerTripped(1.0),
    ]);

    // Degraded mode: Bypasses LLM entirely when budget is spent or circuit breaker is tripped
    if (!ipBudget.withinBudget || req.isSessionDegraded || isBreakerOpen) {
      const degradedResponse: PAInteractionResponse = {
        sequenceId: Date.now(),
        conversationId: sessionId,
        assistant: {
          dialogue: "I've reached my live query limit for this session, but you can jump directly using the buttons below.",
          emotion: "neutral",
          animation: "idle",
        },
        action: {
          type: "SPEAK_ONLY",
        },
        suggestedReplies: ["View Backend Projects", "Contact Opeyemi", "Download Resume"],
      };

      res.status(200).json(degradedResponse);
      return;
    }

    // 3. Layer 3: Versioned Persona-Scoped Canonical Stem Cache Lookup (<1ms, $0)
    // Partitioning by profile version + persona prevents stale factoids and cross-persona answer bleed.
    const canonicalKey = canonicalizeQuery(query);
    const scopedCacheKey = canonicalKey ? `${PROFILE_CACHE_VERSION}:${persona}:${canonicalKey}` : "";
    if (scopedCacheKey) {
      const cached = await getCachedResponse(scopedCacheKey);
      if (cached) {
        const session = await getSession(sessionId);
        res.setHeader("X-PA-Cache", "HIT");
        res.setHeader("X-Canonical-Key", scopedCacheKey);
        if (session) {
          res.setHeader("X-Session-Credits", String(session.creditsRemaining));
        }
        res.status(200).json({
          ...cached,
          conversationId: sessionId,
        });
        return;
      }
    }

    // 4. Concurrency Mutex Lock with AsyncLocalStorage context (Invariant 3)
    await lockContextStorage.run(sessionId, async () => {
      const releaseLock = await acquireSessionLock(sessionId);

      try {
        // 5. Load bounded rolling history (Max 4 turns)
        const history = await getSessionHistory(sessionId);

        // 6. Invoke Gemini LLM with dynamic context & 3500ms timeout
        const interactionResponse = await generatePAInteraction({
          query,
          persona,
          currentRoute,
          sequenceId: Date.now(),
          conversationId: sessionId,
          history,
          timeoutMs: 3500,
        });

        // 7. Ledger updates & Persona-Scoped Cache persistence
        const [quotaResult] = await Promise.all([
          decrementSessionQuota(sessionId, clientIp),
          recordDailyCost(0.0004),
          scopedCacheKey ? setCachedResponse(scopedCacheKey, interactionResponse) : Promise.resolve(),
          appendSessionHistory(sessionId, `[${persona}] ${query}`, interactionResponse.assistant.dialogue),
        ]);

        res.setHeader("X-PA-Cache", "MISS");
        if (scopedCacheKey) res.setHeader("X-Canonical-Key", scopedCacheKey);
        if (quotaResult && quotaResult.creditsRemaining !== undefined) {
          res.setHeader("X-Session-Credits", String(quotaResult.creditsRemaining));
        }

        res.status(200).json(interactionResponse);
      } catch (err) {
        console.error("[PARouter] Execution failure in PA interaction:", err);
        // Clean fallback preventing UI freezes
        res.status(200).json({
          sequenceId: Date.now(),
          conversationId: sessionId,
          assistant: {
            dialogue: "I'm having a brief connection delay. Feel free to explore the projects directly below.",
            emotion: "thinking",
            animation: "idle",
          },
          action: { type: "SPEAK_ONLY" },
          suggestedReplies: ["View Projects", "Contact Directly"],
        });
      } finally {
        await releaseLock();
      }
    });
  }
);
