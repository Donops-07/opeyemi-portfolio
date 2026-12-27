import React, { useEffect, useRef, useState } from "react";
import { PERSONA_THEMES } from "../data/themes.js";
import type { UsePAAssistantReturn } from "../hooks/usePAAssistant.js";
import { useAppStore } from "../store/app-store.js";

interface PAInterfaceProps {
  assistant: UsePAAssistantReturn;
}

const WINDOW_SUBTITLES = {
  client: "Don Ops · Executive Advisor",
  developer: "Don Ops · Systems Assistant",
  casual: "Don Ops · Story Guide",
} as const;

export const PAInterface: React.FC<PAInterfaceProps> = ({ assistant }) => {
  const { persona, paState, isPAOpen, setIsPAOpen, togglePAOpen } = useAppStore();
  const [draft, setDraft] = useState("");
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

    const {
    messages,
    isSubmitting,
    errorBanner,
    rateLimitSeconds,
    isMuted,
    isTypingInputRef,
    sendMessage,
    toggleMute,
    clearError,
  } = assistant;

  useEffect(() => {
    if (isPAOpen) {
      scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSubmitting, isPAOpen]);

  useEffect(() => {
    if (isPAOpen) {
      inputRef.current?.focus();
    }
  }, [isPAOpen]);

  useEffect(() => {
    if (!isPAOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPAOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPAOpen, setIsPAOpen]);

  if (!persona) return null;

  const themeCfg = PERSONA_THEMES[persona];
  const latestSuggestions =
    messages.length > 0
      ? messages[messages.length - 1]?.suggestedReplies ?? themeCfg.paStarterPrompts
      : themeCfg.paStarterPrompts;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || !draft.trim()) return;
    const text = draft;
    setDraft("");
    isTypingInputRef.current = false;
    await sendMessage(text);
  };

  return (
    <aside className={`pa-shell pa-theme-${persona}`} aria-label={themeCfg.paName}>
      {/* Native Tactile OS Window (Adapts Frame, Palette & Typography to Theme) */}
      {isPAOpen && (
        <section
          className="pa-os-window"
          role="dialog"
          aria-modal="false"
          aria-label="AI Assistant Chat"
        >
          <header className="pa-window-bar">
            <div className="pa-win-title-group">
              <span className="pa-win-squares" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <div className="pa-win-heading">
                <h2 className="pa-win-title mono">AI ASSISTANT</h2>
                <span className="pa-win-subtitle mono">{WINDOW_SUBTITLES[persona]}</span>
              </div>
            </div>

            <div className="pa-win-controls">
              <button
                type="button"
                className={`pa-mini-btn mono ${isMuted ? "is-muted" : ""}`}
                onClick={toggleMute}
                aria-pressed={isMuted}
                title={isMuted ? "Unmute activity tips" : "Mute activity tips"}
              >
                {isMuted ? "QUIET" : "WATCH"}
              </button>
              <button
                type="button"
                className="pa-mini-btn mono"
                onClick={() => setIsPAOpen(false)}
                aria-label="Close assistant window"
              >
                ✕
              </button>
            </div>
          </header>

          {errorBanner && (
            <div className="pa-alert-strip mono" role="alert">
              <span>
                {errorBanner}
                {rateLimitSeconds > 0 ? ` (${rateLimitSeconds}s)` : ""}
              </span>
              <button type="button" className="pa-mini-btn mono" onClick={clearError} aria-label="Dismiss alert">
                ✕
              </button>
            </div>
          )}

          <div className="pa-messages-stream" aria-live="polite">
            {messages.map((msg) => (
              <div key={msg.id} className={`pa-msg-row is-${msg.sender}`}>
                <div className="pa-msg-box">
                  {msg.sender === "pa" && msg.tier && persona === "developer" && (
                    <span className={`pa-tier-tag mono tier-${msg.tier.toLowerCase()}`}>
                      {msg.tier === "L1" ? "L1 LOCAL" : msg.tier === "L2" ? "L2 GEMINI" : "L1 FALLBACK"}
                    </span>
                  )}
                  <p>{msg.text}</p>
                  <time className="pa-msg-time mono">{msg.timestamp}</time>
                </div>
              </div>
            ))}

            {isSubmitting && (
              <div className="pa-msg-row is-pa">
                <div className="pa-msg-box is-loading" aria-label="Don Ops is thinking">
                  <span className="pa-dot-bounce" />
                  <span className="pa-dot-bounce" />
                  <span className="pa-dot-bounce" />
                </div>
              </div>
            )}
            <div ref={scrollAnchorRef} />
          </div>

          {latestSuggestions.length > 0 && (
            <div className="pa-prompts-strip" aria-label="Quick Prompts">
              {latestSuggestions.map((prompt) => (
                <button
                  key={`chip-${persona}-${prompt}`}
                  type="button"
                  className="pa-prompt-chip mono"
                  disabled={isSubmitting}
                  onClick={() => void sendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form className="pa-input-bar" onSubmit={handleSubmit}>
            <label htmlFor="pa-chat-input" className="sr-only">
              Ask Don Ops
            </label>
            <input
              ref={inputRef}
              id="pa-chat-input"
              type="text"
              className="pa-input"
              value={draft}
              disabled={isSubmitting}
              maxLength={256}
              autoComplete="off"
              placeholder={
                persona === "developer"
                  ? "Ask about Three.js, Redis, Piscina..."
                  : persona === "client"
                  ? "Ask about ScrapZero, live sites, or timelines..."
                  : "Ask about Opeyemi or how this 3D site works..."
              }
              onFocus={() => {
                isTypingInputRef.current = true;
              }}
              onBlur={() => {
                isTypingInputRef.current = draft.trim().length > 0;
              }}
              onChange={(e) => {
                setDraft(e.target.value);
                isTypingInputRef.current = e.target.value.trim().length > 0;
              }}
            />
            <button
              type="submit"
              className="pa-send-btn mono"
              disabled={isSubmitting || !draft.trim()}
            >
              {isSubmitting ? "..." : "SEND"}
            </button>
          </form>
        </section>
      )}

      {/* Sharp Tactile Launcher Tab (Desktop bottom-right; hidden on mobile since dock has AI Chat) */}
      <button
        type="button"
        className={`pa-launcher-tab mono ${isPAOpen ? "is-open" : ""}`}
        onClick={togglePAOpen}
        aria-expanded={isPAOpen}
        aria-label={isPAOpen ? "Close AI Chat" : "Open AI Chat"}
      >
        <span className={`pa-led state-${paState.toLowerCase()}`} aria-hidden="true" />
        <span>ASK MY AI ASSISTANT</span>
      </button>
    </aside>
  );
};
