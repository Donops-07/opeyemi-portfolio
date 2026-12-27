import type { ActionType, Persona } from "../contracts/pa-interaction.js";

export type ResolutionSource =
  | "CLIENT_HEURISTIC"
  | "CACHE_HIT"
  | "STATIC_DEGRADED"
  | "GEMINI_LLM";

export interface IInteractionAuditDocument {
  id?: string;
  sessionId: string;
  ipHash: string;
  persona: Persona;
  rawQuery: string;
  canonicalKey: string;
  resolutionSource: ResolutionSource;
  actionType: ActionType;
  latencyMs: number;
  tokensConsumed: number;
  createdAt: Date;
}
