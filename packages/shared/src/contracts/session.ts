import { z } from "zod";

export const PoWProofSchema = z.object({
  challenge: z.string().min(8),
  nonce: z.string().min(1),
});
export type PoWProof = z.infer<typeof PoWProofSchema>;

export const SessionChallengeRequestSchema = z.object({
  turnstileToken: z.string().optional(),
  powProof: PoWProofSchema.optional(),
});
export type SessionChallengeRequest = z.infer<typeof SessionChallengeRequestSchema>;

export const SessionChallengeResponseSchema = z.object({
  sessionTicket: z.string().min(1),
  expiresAt: z.number().int().positive(),
  creditsRemaining: z.number().int().nonnegative(),
});
export type SessionChallengeResponse = z.infer<typeof SessionChallengeResponseSchema>;

export const SessionTicketPayloadSchema = z.object({
  sessionId: z.string().min(1),
  ipHash: z.string().min(1),
  iat: z.number().int().positive(),
  exp: z.number().int().positive(),
});
export type SessionTicketPayload = z.infer<typeof SessionTicketPayloadSchema>;
