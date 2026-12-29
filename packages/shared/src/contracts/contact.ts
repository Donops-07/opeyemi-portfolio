import { z } from "zod";
import { PersonaEnum } from "./pa-interaction.js";

export const ContactSubmissionRequestSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name too long"),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000, "Message exceeds 2000 characters"),
  persona: PersonaEnum.default("casual"),
});
export type ContactSubmissionRequest = z.infer<typeof ContactSubmissionRequestSchema>;

export const ContactSubmissionResponseSchema = z.object({
  success: z.boolean(),
  id: z.string().min(1),
  message: z.string(),
});
export type ContactSubmissionResponse = z.infer<typeof ContactSubmissionResponseSchema>;
