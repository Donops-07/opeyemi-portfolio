import type { Persona as BackendPersona } from "@portfolio/shared";

/**
 * UI-facing persona contract matching the user's 3 visitor archetypes.
 * Maps cleanly to @portfolio/shared PersonaEnum ('recruiter' | 'developer' | 'casual').
 */
export type ClientPersona = "client" | "developer" | "casual";

export type ThemeId = "gate" | ClientPersona;

export type AppStage =
  | "BOOTING"
  | "GATE"
  | "TRANSITIONING"
  | "ACTIVE"
  | "FALLBACK_2D";

export type PAState =
  | "IDLE"
  | "PATROLLING"
  | "PROMPTING"
  | "THINKING"
  | "SPEAKING"
  | "GUIDING"
  | "DEGRADED";

export type ResolutionTier = "L1" | "L2" | "FALLBACK";

export interface SectionWaypoint {
  id: string;
  selector: string;
  label: string;
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  paTarget: [number, number, number];
  focusIndex: number;
}

export interface ThreeThemePalette {
  backgroundHex: number;
  fogHex: number;
  fogDensity: number;
  ambientHex: number;
  ambientIntensity: number;
  keyLightHex: number;
  keyLightIntensity: number;
  rimLightHex: number;
  rimLightIntensity: number;
  paBodyHex: number;
  paBodyMetalness: number;
  paBodyRoughness: number;
  paCoreHex: number;
  paRingPrimaryHex: number;
  paRingSecondaryHex: number;
  paVisorHex: number;
}

export interface PersonaThemeConfig {
  id: ClientPersona;
  label: string;
  shortLabel: string;
  badge: string;
  tagline: string;
  gateDescription: string;
  metaThemeColor: string;
  paName: string;
  paSubtitle: string;
  paGreeting: string;
  paStarterPrompts: readonly string[];
  three: ThreeThemePalette;
  waypoints: readonly SectionWaypoint[];
}

export interface ChatMessage {
  id: string;
  sender: "user" | "pa";
  text: string;
  timestamp: string;
  tier?: ResolutionTier;
  suggestedReplies?: readonly string[];
}

export interface ProactiveNudge {
  id: string;
  sectionId: string;
  message: string;
  suggestedReplies: readonly string[];
}

export function toBackendPersona(persona: ClientPersona): BackendPersona {
  return persona === "client" ? "recruiter" : persona;
}

export function normalizeClientPersona(raw: string | null | undefined): ClientPersona | null {
  if (!raw) return null;
  const val = raw.toLowerCase().trim();
  if (val === "client" || val === "recruiter") return "client";
  if (val === "developer" || val === "dev") return "developer";
  if (val === "casual" || val === "visitor") return "casual";
  return null;
}
