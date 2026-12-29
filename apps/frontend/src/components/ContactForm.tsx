import React, { useState } from "react";
import { PROFILE_META } from "../data/portfolio-content.js";
import { submitContactInquiry } from "../services/contact-service.js";
import type { ClientPersona } from "../types/portfolio.js";

interface ContactFormProps {
  persona: ClientPersona;
  heading: string;
  subtext: string;
  messagePlaceholder: string;
  submitLabel: string;
  showIntentToggle?: boolean;
}

export const ContactForm: React.FC<ContactFormProps> = ({
  persona,
  heading,
  subtext,
  messagePlaceholder,
  submitLabel,
  showIntentToggle = false,
}) => {
  const [inquiryIntent, setInquiryIntent] = useState<"project" | "hiring">("project");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusKind, setStatusKind] = useState<"idle" | "success" | "error">("idle");
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"name" | "email" | "message", string>>>({});
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setStatusMessage(null);
    setFieldErrors({});
    setOfflineFallback(false);

    const rawTrimmed = message.trim();
    const intentPrefix = showIntentToggle
      ? inquiryIntent === "hiring"
        ? "[Hiring / Role] "
        : "[Client Project] "
      : "";
    const payloadMessage = `${intentPrefix}${rawTrimmed}`;

    const res = await submitContactInquiry({
      name,
      email,
      rawMessage: rawTrimmed,
      message: payloadMessage,
      persona,
    });
    setIsSubmitting(false);

    if (res.ok) {
      setStatusKind("success");
      setStatusMessage(`${res.message}${res.id ? ` (Ref: ${res.id})` : ""}`);
      setName("");
      setEmail("");
      setMessage("");
    } else {
      setStatusKind("error");
      setStatusMessage(res.message);
      setFieldErrors(res.fieldErrors ?? {});
      setOfflineFallback(Boolean(res.offlineFallback));
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_META.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = `mailto:${PROFILE_META.email}`;
    }
  };

  const intentLabel =
    showIntentToggle && inquiryIntent === "hiring" ? "HIRING / ROLE" : persona.toUpperCase();

  const mailtoHref = `mailto:${PROFILE_META.email}?subject=${encodeURIComponent(
    `[${intentLabel}] Inquiry from ${name || "Portfolio Visitor"}`
  )}&body=${encodeURIComponent(message)}`;

  const resolvedPlaceholder =
    showIntentToggle && inquiryIntent === "hiring"
      ? "Share the role, team, interview timeline, or engineering context..."
      : messagePlaceholder;

  return (
    <div className="contact-block">
      <h2 className="section-display contact-heading">{heading}</h2>
      <p className="editorial-sub">{subtext}</p>

      <form className="contact-grid" onSubmit={handleSubmit} noValidate>
        {showIntentToggle && (
          <fieldset className="intent-toggle-group field-full">
            <legend className="mono">INQUIRY TYPE</legend>
            <div className="intent-toggle-pills">
              <button
                type="button"
                className={`intent-pill mono ${inquiryIntent === "project" ? "is-active" : ""}`}
                aria-pressed={inquiryIntent === "project"}
                onClick={() => setInquiryIntent("project")}
              >
                CLIENT PROJECT
              </button>
              <button
                type="button"
                className={`intent-pill mono ${inquiryIntent === "hiring" ? "is-active" : ""}`}
                aria-pressed={inquiryIntent === "hiring"}
                onClick={() => setInquiryIntent("hiring")}
              >
                HIRING / ROLE
              </button>
            </div>
          </fieldset>
        )}
        <div className="field-group">
          <label htmlFor={`contact-name-${persona}`} className="mono">
            YOUR NAME
          </label>
          <input
            id={`contact-name-${persona}`}
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            disabled={isSubmitting}
            onChange={(e) => setName(e.target.value)}
            placeholder="What should I call you?"
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name && <span className="field-err mono">{fieldErrors.name}</span>}
        </div>

        <div className="field-group">
          <label htmlFor={`contact-email-${persona}`} className="mono">
            EMAIL ADDRESS
          </label>
          <input
            id={`contact-email-${persona}`}
            type="email"
            required
            maxLength={150}
            value={email}
            disabled={isSubmitting}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Where can I reply?"
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email && <span className="field-err mono">{fieldErrors.email}</span>}
        </div>

        <div className="field-group field-full">
          <label htmlFor={`contact-msg-${persona}`} className="mono">
            MESSAGE
          </label>
          <textarea
            id={`contact-msg-${persona}`}
            rows={4}
            required
            minLength={10}
            maxLength={2000}
            value={message}
            disabled={isSubmitting}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={resolvedPlaceholder}
            aria-invalid={Boolean(fieldErrors.message)}
          />
          {fieldErrors.message && <span className="field-err mono">{fieldErrors.message}</span>}
        </div>

        {statusMessage && (
          <div
            className={`contact-status mono is-${statusKind}`}
            role={statusKind === "error" ? "alert" : "status"}
            aria-live="polite"
          >
            <span>{statusMessage}</span>
            {offlineFallback && (
              <a href={mailtoHref} className="inline-text-link">
                EMAIL DIRECTLY ↗
              </a>
            )}
          </div>
        )}

        <div className="contact-actions field-full">
          <button type="submit" className="tactile-btn primary" disabled={isSubmitting}>
            {isSubmitting ? "SENDING..." : submitLabel}
          </button>

          <button type="button" className="tactile-btn secondary mono" onClick={handleCopyEmail}>
            {copied ? "✓ COPIED EMAIL" : PROFILE_META.email}
          </button>
        </div>
      </form>
    </div>
  );
};
