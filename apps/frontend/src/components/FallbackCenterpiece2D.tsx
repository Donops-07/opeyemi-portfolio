import React from "react";
import { CASUAL_STORY_CHAPTERS } from "../data/portfolio-content.js";
import { getTechLogoDataUri } from "../data/tech-logos.js";
import { soundEngine } from "../services/sound-engine.js";
import { useAppStore } from "../store/app-store.js";
import { CUT_PANEL_SPECS } from "../three/worlds/ClientWorld.js";
import { DEV_KEY_MODULES } from "../three/worlds/DeveloperWorld.js";
import type { ClientPersona } from "../types/portfolio.js";

interface FallbackCenterpiece2DProps {
  persona: ClientPersona;
  variant: "hero" | "dock" | "footer";
}

/**
 * Interactive semantic 2D fallback centerpiece rendered inside hero/dock/footer
 * anchor zones whenever WebGL is disabled (e.g. prefers-reduced-motion or no GPU).
 */
export const FallbackCenterpiece2D: React.FC<FallbackCenterpiece2DProps> = ({
  persona,
  variant,
}) => {
  const {
    hoveredPartId,
    selectedCaseId,
    devFocusedArchNode,
    selectedStoryId,
    setHoveredPartId,
    setSelectedCaseId,
    setDevFocusedArchNode,
    setSelectedStoryId,
  } = useAppStore();

  const isCompact = variant === "footer";

  if (persona === "client") {
    return (
      <div
        className={`fallback-2d-sheet ${isCompact ? "is-compact" : ""}`}
        role="group"
        aria-label="ScrapZero 2D Cutting Layout Blueprint"
      >
        <div className="fallback-2d-header mono">
          <span>SCRAPZERO · 2D GUILLOTINE SHEET</span>
          <span>0MM KERF · EXACT CUT</span>
        </div>
        <div className="fallback-2d-sheet-grid">
          {CUT_PANEL_SPECS.map((spec) => {
            const isSelected = selectedCaseId === spec.caseId;
            const isHot = hoveredPartId === spec.id || hoveredPartId === spec.caseId;
            return (
              <button
                key={`${variant}-${spec.id}`}
                type="button"
                className={`fallback-2d-panel ${isSelected ? "is-selected" : ""} ${isHot ? "is-hot" : ""}`}
                style={{
                  backgroundColor: spec.bgColor,
                  color: spec.fgColor,
                  borderColor: spec.accentColor,
                }}
                aria-label={spec.label}
                aria-pressed={isSelected}
                onMouseEnter={() => {
                  soundEngine.playHoverTick();
                  setHoveredPartId(spec.id);
                }}
                onMouseLeave={() => setHoveredPartId(null)}
                onClick={() => {
                  soundEngine.playMetallicSnap();
                  if (spec.caseId === "case-sprint") {
                    document
                      .querySelector("#section-client-contact")
                      ?.scrollIntoView({ behavior: "smooth" });
                  } else {
                    setSelectedCaseId(spec.caseId);
                  }
                }}
              >
                <span className="f2d-code mono" style={{ color: spec.accentColor }}>
                  {spec.code}
                </span>
                <strong className="f2d-title">{spec.title}</strong>
                <span className="f2d-sub mono">{spec.sublabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (persona === "developer") {
    return (
      <div
        className={`fallback-2d-deck ${isCompact ? "is-compact" : ""}`}
        role="group"
        aria-label="16-Module Systems Architecture Deck"
      >
        <div className="fallback-2d-header mono">
          <span>16-KEY SYSTEMS DECK · 2D</span>
          <span>5 BOUNDARIES</span>
        </div>
        <div className="fallback-2d-deck-grid">
          {DEV_KEY_MODULES.map((mod) => {
            const nodeTag = `node-${mod.archNodeIndex}`;
            const isActive = devFocusedArchNode === mod.archNodeIndex;
            const isHot = hoveredPartId === mod.id || hoveredPartId === nodeTag;
            const logoUri = getTechLogoDataUri(mod.id);
            return (
              <button
                key={`${variant}-${mod.id}`}
                type="button"
                className={`fallback-2d-key ${isActive ? "is-selected" : ""} ${isHot ? "is-hot" : ""}`}
                style={{
                  backgroundColor: mod.bgColor,
                  color: mod.fgColor,
                  borderColor: mod.accentColor,
                }}
                aria-label={mod.hoverLabel}
                aria-pressed={isActive}
                onMouseEnter={() => {
                  soundEngine.playHoverTick();
                  setHoveredPartId(mod.id);
                }}
                onMouseLeave={() => setHoveredPartId(null)}
                onClick={() => {
                  soundEngine.playMechanicalClick();
                  setDevFocusedArchNode(mod.archNodeIndex);
                }}
              >
                <div className="f2d-key-top">
                  <span className="f2d-code mono" style={{ color: mod.accentColor }}>
                    {mod.code}
                  </span>
                  {logoUri && (
                    <img src={logoUri} alt="" aria-hidden="true" className="f2d-logo" />
                  )}
                </div>
                <strong className="f2d-title">{mod.title}</strong>
                <span className="f2d-sub mono">{mod.sublabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fallback-2d-polaroids ${isCompact ? "is-compact" : ""}`}
      role="group"
      aria-label="Story Photo Gallery"
    >
      {CASUAL_STORY_CHAPTERS.map((chap) => {
        const isSelected = selectedStoryId === chap.id;
        const isHot = hoveredPartId === chap.id;
        return (
          <button
            key={`${variant}-${chap.id}`}
            type="button"
            className={`fallback-2d-polaroid ${isSelected ? "is-selected" : ""} ${isHot ? "is-hot" : ""}`}
            aria-label={`Chapter ${chap.number}: ${chap.title}`}
            aria-pressed={isSelected}
            onMouseEnter={() => {
              soundEngine.playHoverTick();
              setHoveredPartId(chap.id);
            }}
            onMouseLeave={() => setHoveredPartId(null)}
            onClick={() => {
              soundEngine.playPaperFlip();
              setSelectedStoryId(chap.id);
            }}
          >
            <img
              src={chap.image}
              alt={chap.imageAlt}
              className="f2d-polaroid-img"
              loading="lazy"
              decoding="async"
            />
            <span className="f2d-polaroid-meta mono">CHAPTER {chap.number}</span>
            <strong className="f2d-polaroid-title">{chap.shortTitle}</strong>
          </button>
        );
      })}
    </div>
  );
};
