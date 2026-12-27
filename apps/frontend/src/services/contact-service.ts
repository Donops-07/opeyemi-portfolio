import {
  ContactSubmissionRequestSchema,
  ContactSubmissionResponseSchema,
} from "@portfolio/shared";
import { toBackendPersona, type ClientPersona } from "../types/portfolio.js";

export interface ContactSubmitPayload {
  name: string;
  email: string;
  message: string;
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
  const wirePayload = {
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    message: payload.message.trim(),
    persona: toBackendPersona(payload.persona),
  };

  const validation = ContactSubmissionRequestSchema.safeParse(wirePayload);
  if (!validation.success) {
    const flat = validation.error.flatten().fieldErrors;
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

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch("/api/v1/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validation.data),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (res.status === 429) {
      return {
        ok: false,
        message: "Too many submissions in a short window. Please wait a minute or email ogunshinaopeyemi5@gmail.com directly.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        message: `Server returned status ${res.status}. You can retry or email ogunshinaopeyemi5@gmail.com directly.`,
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
