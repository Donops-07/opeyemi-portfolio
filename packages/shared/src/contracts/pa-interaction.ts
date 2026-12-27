import { z } from "zod";
import { isValidRoute, isValidSelector } from "../manifest/index.js";

const BasePersonaEnum = z.enum(["recruiter", "developer", "casual"]);
export const PersonaEnum = z.preprocess(
  (val) => (typeof val === "string" && val.toLowerCase().trim() === "client" ? "recruiter" : val),
  BasePersonaEnum
);
export type Persona = z.infer<typeof BasePersonaEnum>;

export const ActionTypeEnum = z.enum([
  "NAVIGATE_AND_FOCUS",
  "FILTER_VIEW",
  "OPEN_MODAL",
  "SPEAK_ONLY",
]);
export type ActionType = z.infer<typeof ActionTypeEnum>;

export const EmotionEnum = z.enum([
  "neutral",
  "focused",
  "excited",
  "thinking",
  "apologetic",
]);
export type Emotion = z.infer<typeof EmotionEnum>;

export const AnimationEnum = z.enum([
  "idle",
  "float_to_target",
  "wave",
  "nod",
  "alert",
]);
export type Animation = z.infer<typeof AnimationEnum>;

export const ActionTargetSchema = z.object({
  route: z.string().min(1),
  selector: z.string().optional(),
  scrollBehavior: z.enum(["smooth", "instant"]).default("smooth"),
  offsetPx: z.number().default(0),
});
export type ActionTarget = z.infer<typeof ActionTargetSchema>;

export const ActionFilterSchema = z.object({
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
});
export type ActionFilter = z.infer<typeof ActionFilterSchema>;

export const ActionHighlightSchema = z.object({
  elementId: z.string().min(1),
  durationMs: z.number().int().min(500).max(10000).default(3500),
});
export type ActionHighlight = z.infer<typeof ActionHighlightSchema>;

export const AssistantDialogueSchema = z.object({
  dialogue: z.string().min(1).max(500),
  emotion: EmotionEnum.default("neutral"),
  animation: AnimationEnum.default("idle"),
});
export type AssistantDialogue = z.infer<typeof AssistantDialogueSchema>;

export const PAActionSchema = z.object({
  type: ActionTypeEnum,
  target: ActionTargetSchema.optional(),
  filter: ActionFilterSchema.optional(),
  highlight: ActionHighlightSchema.optional(),
});
export type PAAction = z.infer<typeof PAActionSchema>;

export const PAInteractionRequestSchema = z.object({
  query: z.string().min(1, "Query cannot be empty").max(256, "Query exceeds max 256 characters").trim(),
  persona: PersonaEnum.default("casual"),
  currentRoute: z.string().min(1).max(64).default("/"),
});
export type PAInteractionRequest = z.infer<typeof PAInteractionRequestSchema>;

export const PAInteractionResponseSchema = z.object({
  sequenceId: z.number().int().nonnegative(),
  conversationId: z.string().min(1),
  assistant: AssistantDialogueSchema,
  action: PAActionSchema,
  suggestedReplies: z.array(z.string()).max(4).default([]),
});
export type PAInteractionResponse = z.infer<typeof PAInteractionResponseSchema>;

/**
 * Defensive sanitizer: Sanitizes raw LLM output against the site manifest.
 * If routes/anchors do not exist in the manifest, gracefully strips them
 * or degrades to SPEAK_ONLY to guarantee client stability.
 */
export function sanitizeInteractionResponse(
  raw: unknown,
  sequenceId: number,
  conversationId: string
): PAInteractionResponse {
  const parseResult = PAInteractionResponseSchema.safeParse(raw);

  if (!parseResult.success) {
    return {
      sequenceId,
      conversationId,
      assistant: {
        dialogue: "I'm looking into that for you. You can explore the featured projects and background below.",
        emotion: "thinking",
        animation: "idle",
      },
      action: {
        type: "SPEAK_ONLY",
      },
      suggestedReplies: ["View Projects", "Contact Me", "Download Resume"],
    };
  }

  const data = parseResult.data;

  // Validate target against site manifest if action involves navigation
  if (data.action.type === "NAVIGATE_AND_FOCUS" && data.action.target) {
    const isRouteValid = isValidRoute(data.action.target.route);
    const isSelectorValid = !data.action.target.selector || isValidSelector(data.action.target.selector);

    if (!isRouteValid) {
      data.action.target.route = "/";
      data.action.target.selector = undefined;
    } else if (!isSelectorValid) {
      data.action.target.selector = undefined;
    }
  }

  return data;
}
