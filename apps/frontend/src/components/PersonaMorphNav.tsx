import React from "react";
import { PERSONA_ORDER } from "../data/themes.js";
import { soundEngine } from "../services/sound-engine.js";
import { useAppStore } from "../store/app-store.js";
import type { ClientPersona } from "../types/portfolio.js";

interface GateOptionCopy {
  id: ClientPersona;
  index: string;
  title: string;
  short: string;
  microTag: string;
  previewLine: string;
}

const GATE_OPTIONS: Record<ClientPersona, GateOptionCopy> = {
  client: {
    id: "client",
    index: "01",
    title: "Clients & Hiring",
    short: "Hire",
    microTag: "Websites · Portals · Tools · Hiring",
    previewLine:
      "Websites, online stores, school portals, custom tools, and my hiring brief.",
  },
  developer: {
    id: "developer",
    index: "02",
    title: "Developer",
    short: "Dev",
    microTag: "Systems · 16-Key 3D Deck · Code",
    previewLine:
      "Architecture notes, a clickable 16-key 3D systems deck, and code invariants.",
  },
  casual: {
    id: "casual",
    index: "03",
    title: "Casual Visitor",
    short: "Visitor",
    microTag: "Story · Photos · Community",
    previewLine:
      "A simple, plain-English look at my story, teaching, and community work.",
  },
};

function PersonaIcon({ persona }: { persona: ClientPersona }) {
  switch (persona) {
    case "client":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" />
          <path d="M8 7V4h8v3M3 12h18" />
        </svg>
      );
    case "developer":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
          <line x1="14" y1="4" x2="10" y2="20" />
        </svg>
      );
    case "casual":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
  }
}

/**
 * Dual-Mode Morph Navigation:
 * 1. Landing Gate (persona === null): Open full-viewport architectural blueprint stage
 *    where the 3D Don Ops PA patrols freely above 3 razor-sharp tactile triggers.
 * 2. Docked App Navigation (persona !== null):
 *    - Desktop (>=768px): Far-left vertical icon rail (68px).
 *    - Mobile (<768px): Far-bottom horizontal native app dock.
 */
export const PersonaMorphNav: React.FC = () => {
  const {
    persona,
    stage,
    isTransitioning,
    hoveredGatePersona,
    isPAOpen,
    isSoundMuted,
    paState,
    selectPersona,
    openLandingGate,
    setHoveredGatePersona,
    togglePAOpen,
    toggleSoundMuted,
  } = useAppStore();

  if (persona === null) {
    const speech = hoveredGatePersona
      ? GATE_OPTIONS[hoveredGatePersona].previewLine
      : "Pick the view that fits you best.";

    return (
      <main
        className={`gate-stage ${isTransitioning ? "is-morphing-out" : ""}`}
        aria-labelledby="gate-heading"
      >
        <header className="gate-topbar mono">
          <span className="gate-wordmark">&lt;Opeyemi/Alabi · OOA&gt;</span>
          <span className="gate-coords">OSOGBO · LAGOS · NG</span>
        </header>

        {/* Giant typographic anchor behind the live 3D patrolling PA */}
        <div className="gate-hero-backdrop" aria-hidden="true">
          <span className="gate-giant-name">OPEYEMI</span>
          {stage === "FALLBACK_2D" && <span className="gate-2d-badge mono">2D MODE</span>}
        </div>

        {/* Clear identity headline + 1 PA line + 3 tactile perspective buttons */}
        <section className="gate-controls-band" aria-live="polite">
          <div className="gate-identity-intro">
            <h1 id="gate-heading" className="gate-identity-title">
              Ogunshina Opeyemi Alabi | Full-Stack &amp; Backend Engineer
            </h1>
            <p className="gate-identity-sub">
              Websites, portals, custom business tools, and reliable Node.js systems.
            </p>
          </div>

          <div className="gate-pa-speech-row">
            <span
              className={`gate-pa-tag mono ${
                hoveredGatePersona ? `is-preview-${hoveredGatePersona}` : ""
              }`}
            >
              DON OPS
            </span>
            <p className="gate-pa-line">{speech}</p>
          </div>

          <nav className="gate-triggers" aria-label="Choose Visitor Perspective">
            {PERSONA_ORDER.map((id) => {
              const opt = GATE_OPTIONS[id];
              const isHovered = hoveredGatePersona === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`gate-trigger gate-trigger-${id} ${isHovered ? "is-hovered" : ""}`}
                  disabled={isTransitioning}
                  onClick={() => selectPersona(id)}
                  onMouseEnter={() => {
                    soundEngine.playHoverTick();
                    setHoveredGatePersona(id);
                  }}
                  onMouseLeave={() => setHoveredGatePersona(null)}
                  onFocus={() => setHoveredGatePersona(id)}
                  onBlur={() => setHoveredGatePersona(null)}
                >
                  <span className="gate-trigger-head mono">
                    <span>{opt.index}</span>
                    <PersonaIcon persona={id} />
                  </span>
                  <strong className="gate-trigger-title">{opt.title}</strong>
                  <span className="gate-trigger-micro mono">{opt.microTag}</span>
                </button>
              );
            })}
          </nav>
        </section>
      </main>
    );
  }

  return (
    <nav className={`morph-dock dock-theme-${persona}`} aria-label="Perspective Navigation">
      {/* Gate Reset Brand Icon */}
      <button
        type="button"
        className="dock-btn dock-brand-btn"
        onClick={openLandingGate}
        disabled={isTransitioning}
        title="Return to Intro Gate"
        aria-label="Return to Intro Gate"
      >
        <img src="/ope_favicon-removebg-preview.png" alt="OOA" className="dock-brand-img" />
        <span className="dock-tip mono">INTRO GATE</span>
      </button>

      {/* The 3 Morphed Persona Icons */}
      <div className="dock-tabs" role="tablist" aria-label="Switch Perspective">
        {PERSONA_ORDER.map((id) => {
          const opt = GATE_OPTIONS[id];
          const isActive = persona === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={isTransitioning}
              className={`dock-btn dock-persona-btn ${isActive ? "is-active" : ""}`}
              onClick={() => selectPersona(id)}
              title={`${opt.title}: ${opt.microTag}`}
              aria-label={`Switch to ${opt.title}`}
            >
              <PersonaIcon persona={id} />
              <span className="dock-mobile-label mono">{opt.short}</span>
              <span className="dock-tip mono">{opt.index} · {opt.title.toUpperCase()}</span>
            </button>
          );
        })}
      </div>

      {/* Sound + PA Controls */}
      <div className="dock-utils">
        <button
          type="button"
          className={`dock-btn dock-sound-btn ${isSoundMuted ? "is-muted" : ""}`}
          onClick={toggleSoundMuted}
          aria-pressed={isSoundMuted}
          title={isSoundMuted ? "Unmute tactile sound" : "Mute tactile sound"}
          aria-label={isSoundMuted ? "Unmute tactile sound" : "Mute tactile sound"}
        >
          {isSoundMuted ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
          <span className="dock-tip mono">{isSoundMuted ? "SOUND OFF" : "SOUND ON"}</span>
        </button>

        <button
          type="button"
          className={`dock-btn dock-pa-btn ${isPAOpen ? "is-open" : ""}`}
          onClick={togglePAOpen}
          aria-expanded={isPAOpen}
          title="Ask My AI Assistant"
          aria-label="Toggle AI Chat"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <circle cx="9" cy="10" r="1" fill="currentColor" />
            <circle cx="15" cy="10" r="1" fill="currentColor" />
          </svg>
          <span className={`dock-pa-led state-${paState.toLowerCase()}`} aria-hidden="true" />
          <span className="dock-mobile-label mono">AI Chat</span>
          <span className="dock-tip mono">AI CHAT</span>
        </button>
      </div>
    </nav>
  );
};
