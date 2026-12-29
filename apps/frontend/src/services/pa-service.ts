import {
  PAInteractionResponseSchema,
  type PAInteractionResponse,
} from "@portfolio/shared";
import {
  toBackendPersona,
  type ClientPersona,
  type ResolutionTier,
} from "../types/portfolio.js";
import { apiUrl } from "./api-base.js";
import { solveProofOfWork } from "./pow-client.js";
import { resolveLocalKnowledge } from "./pa-knowledge.js";

export interface PAQueryResult {
  dialogue: string;
  tier: ResolutionTier;
  targetSelector?: string;
  focusArchNodeIndex?: number;
  suggestedReplies: readonly string[];
  rateLimitRetrySec?: number;
  errorBanner?: string;
}

class PAServiceClient {
  private sessionTicket: string | null = null;
  private handshakePromise: Promise<string | null> | null = null;
  private activeAbort: AbortController | null = null;

  public async ensureSessionTicket(): Promise<string | null> {
    if (this.sessionTicket) return this.sessionTicket;
    if (this.handshakePromise) return this.handshakePromise;

    this.handshakePromise = (async () => {
      try {
        const powProof = await solveProofOfWork(`challenge_seed_${Date.now()}`, 3, 5000);
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 4500);

        const res = await fetch(apiUrl("/session/challenge"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ powProof }),
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);

        if (!res.ok) return null;
        const data = (await res.json()) as { sessionTicket?: string };
        if (typeof data.sessionTicket === "string" && data.sessionTicket.length > 0) {
          this.sessionTicket = data.sessionTicket;
          return this.sessionTicket;
        }
        return null;
      } catch {
        // Backend offline or cold-starting; L1 local engine still works seamlessly
        return null;
      } finally {
        this.handshakePromise = null;
      }
    })();

    return this.handshakePromise;
  }

  public abortActiveQuery(): void {
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
  }

  private async postInteraction(
    trimmed: string,
    persona: ClientPersona,
    currentRoute: string,
    ticket: string | null,
    signal: AbortSignal
  ): Promise<Response> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (ticket) {
      headers["X-Session-Ticket"] = ticket;
    }

    return fetch(apiUrl("/pa/interaction"), {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: trimmed,
        persona: toBackendPersona(persona),
        currentRoute,
      }),
      signal,
    });
  }

  public async ask(
    query: string,
    persona: ClientPersona,
    currentRoute = "/"
  ): Promise<PAQueryResult> {
    const trimmed = query.trim().slice(0, 256);
    const localResult = resolveLocalKnowledge(trimmed, persona);

    // 1. Fast L1 Local Resolution (<1ms, 0 tokens) for high-confidence known intents
    if (localResult.matched) {
      return {
        dialogue: localResult.dialogue,
        tier: "L1",
        targetSelector: localResult.targetSelector,
        focusArchNodeIndex: localResult.focusArchNodeIndex,
        suggestedReplies: localResult.suggestedReplies,
      };
    }

    // 2. Acquire PoW session ticket BEFORE starting the LLM abort timer
    this.abortActiveQuery();
    const ticket = await this.ensureSessionTicket();
    if (!ticket) {
      return {
        dialogue: localResult.dialogue,
        tier: "FALLBACK",
        targetSelector: localResult.targetSelector,
        suggestedReplies: localResult.suggestedReplies,
        errorBanner: "Live AI gateway is offline. Answered with the local assistant.",
      };
    }

    const controller = new AbortController();
    this.activeAbort = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 9000);

    try {
      let res = await this.postInteraction(trimmed, persona, currentRoute, ticket, controller.signal);

      // Retry once if the server reports expired/invalid ticket
      if (res.status === 401) {
        this.sessionTicket = null;
        const freshTicket = await this.ensureSessionTicket();
        if (!freshTicket) {
          throw new Error("SESSION_EXPIRED");
        }
        res = await this.postInteraction(
          trimmed,
          persona,
          currentRoute,
          freshTicket,
          controller.signal
        );
      }

      window.clearTimeout(timeoutId);

      if (res.status === 429) {
        const retryHeader = res.headers.get("Retry-After");
        const retrySec = retryHeader ? Math.max(5, parseInt(retryHeader, 10) || 60) : 60;
        return {
          dialogue: localResult.dialogue,
          tier: "FALLBACK",
          targetSelector: localResult.targetSelector,
          suggestedReplies: localResult.suggestedReplies,
          rateLimitRetrySec: retrySec,
          errorBanner: `Live AI rate limit reached. Local assistant active (retry in ${retrySec}s).`,
        };
      }

      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }

      const json: unknown = await res.json();
      const parsed = PAInteractionResponseSchema.safeParse(json);
      if (!parsed.success) {
        throw new Error("INVALID_RESPONSE_CONTRACT");
      }

      const data: PAInteractionResponse = parsed.data;
      return {
        dialogue: data.assistant.dialogue,
        tier: "L2",
        targetSelector: data.action.target?.selector,
        suggestedReplies:
          data.suggestedReplies.length > 0
            ? data.suggestedReplies
            : localResult.suggestedReplies,
      };
    } catch (err) {
      window.clearTimeout(timeoutId);
      const isAbort = (err as Error)?.name === "AbortError";
      return {
        dialogue: localResult.dialogue,
        tier: "FALLBACK",
        targetSelector: localResult.targetSelector,
        suggestedReplies: localResult.suggestedReplies,
        errorBanner: isAbort
          ? "Live AI gateway timed out. Answered with the local assistant."
          : "Live AI gateway is unavailable. Answered with the local assistant.",
      };
    } finally {
      if (this.activeAbort === controller) {
        this.activeAbort = null;
      }
    }
  }
}

export const paService = new PAServiceClient();
