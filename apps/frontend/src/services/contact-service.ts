import {
  ContactSubmissionRequestSchema,
  ContactSubmissionResponseSchema,
  OWNER_PROFILE,
} from "@portfolio/shared";
import { toBackendPersona, type ClientPersona } from "../types/portfolio.js";
import { apiUrl } from "./api-base.js";

export interface ContactSubmitPayload {
  name: string;
  email: string;
  message: string;
  /** Optional raw message validated BEFORE any intent prefix is added */
  rawMessage?: string;
  persona: ClientPersona;
}

export interface ContactSubmitResult {
  ok: boolean;
  id?: string;
  message: string;
  fieldErrors?: Partial<Record<"name" | "email" | "message", string>>;
  offlineFallback?: boolean;
}

export async function submitContactInquiry(
  payload: ContactSubmitPayload
): Promise<ContactSubmitResult> {
  const ownerEmail = OWNER_PROFILE.identity.email;

  // Validate raw user input first so short messages like "hi" aren't masked by intent prefixes
  const rawValidation = ContactSubmissionRequestSchema.safeParse({
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    message: (payload.rawMessage ?? payload.message).trim(),
    persona: toBackendPersona(payload.persona),
  });

  if (!rawValidation.success) {
    const flat = rawValidation.error.flatten().fieldErrors;
    return {
      ok: false,
      message: "Please review the highlighted fields before sending.",
      fieldErrors: {
        name: flat.name?.[0],
        email: flat.email?.[0],
        message: flat.message?.[0],
      },
    };
  }

  const wirePayload = {
    ...rawValidation.data,
    message: payload.message.trim().slice(0, 2000),
  };

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(apiUrl("/contact"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(wirePayload),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (res.status === 429) {
      return {
        ok: false,
        message: `Too many submissions in a short window. Please wait a minute or email ${ownerEmail} directly.`,
      };
    }

    if (res.status === 503) {
      return {
        ok: false,
        offlineFallback: true,
        message:
          "Message storage is temporarily unavailable. Click 'Email Directly' so your message reaches Opeyemi without delay.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        offlineFallback: true,
        message: `Server returned status ${res.status}. You can retry or email ${ownerEmail} directly.`,
      };
    }

    const parsed = ContactSubmissionResponseSchema.safeParse(await res.json());
    if (!parsed.success || !parsed.data.success) {
      return {
        ok: false,
        message: "Received an unexpected response from the server. Please retry.",
      };
    }

    return {
      ok: true,
      id: parsed.data.id,
      message: parsed.data.message,
    };
  } catch {
    window.clearTimeout(timeoutId);
    return {
      ok: false,
      offlineFallback: true,
      message:
        "The live backend is currently waking up or offline. Click 'Email Directly' to send via your mail app, or retry in a moment.",
    };
  }
}
