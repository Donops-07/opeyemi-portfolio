import type { Persona } from "../contracts/pa-interaction.js";

export type ContactStatus = "UNREAD" | "REPLIED" | "ARCHIVED";

export interface IContactDocument {
  id?: string;
  name: string;
  email: string;
  message: string;
  persona: Persona;
  ipHash: string;
  status: ContactStatus;
  createdAt: Date;
  updatedAt: Date;
}
