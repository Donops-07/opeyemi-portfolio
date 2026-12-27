import React, { useEffect, useRef } from "react";
import {
  DEV_ARCH_NODES,
  DEV_STACK_GROUPS,
  DEV_SYSTEM_SPECS,
  PROFILE_META,
} from "../../data/portfolio-content.js";
import { useProjectDeepDiveParam } from "../../hooks/useProjectDeepDiveParam.js";
import { soundEngine } from "../../services/sound-engine.js";
import { useAppStore } from "../../store/app-store.js";
import { DEV_KEY_MODULES } from "../../three/worlds/DeveloperWorld.js";
import { ContactForm } from "../ContactForm.js";
import { FallbackCenterpiece2D } from "../FallbackCenterpiece2D.js";
import { SiteStatusStrip } from "../SiteStatusStrip.js";

interface DeveloperViewProps {
  onAskPA: (prompt: string) => void;
}

const RESUME_PDF_PATH = "/Ogunshina-Opeyemi-Resume.pdf";

const DEV_NAV = [
  { id: "dn-deck", label: "DECK", href: "#section-dev-architecture" },
  { id: "dn-sys", label: "SYSTEMS", href: "#section-dev-systems" },
  { id: "dn-stack", label: "STACK", href: "#section-dev-benchmarks" },
  { id: "dn-contact", label: "PING", href: "#section-dev-contact" },
] as const;

export const DeveloperView: React.FC<DeveloperViewProps> = ({ onAskPA }) => {
  const { stage, devFocusedArchNode, hoveredPartId, setDevFocusedArchNode, setHoveredPartId } =
    useAppStore();
  const { activeProject, openDeepDive, closeDeepDive } = useProjectDeepDiveParam(DEV_SYSTEM_SPECS);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const is2D = stage === "FALLBACK_2D";

  const activeNode = DEV_ARCH_NODES[devFocusedArchNode] ?? DEV_ARCH_NODES[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeProject) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activeProject]);

  return (
    <main className="editorial-main theme-surface-developer" aria-label="Developer Systems Portfolio">
      <SiteStatusStrip
        persona="developer"
        contactHref="#section-dev-contact"
        navLinks={DEV_NAV}
      />

      {/* BAND 1 (MATTE INK): Hero + Assembled 16-Module 3D Hardware Deck */}
      <section
        id="section-dev-hero"
        data-waypoint="true"
        className="chapter-band band-dark hero-band"
      >
        <div className="band-inner hero-split">
          <div className="hero-copy-col">
            <span className="chapter-index mono">
              [00] FULL-STACK &amp; BACKEND SYSTEMS ENGINEER · TYPESCRIPT · NODE.JS · WEBGL
            </span>
            <h1 className="giant-display">
              STRICT STATE.
              <br />
              RAW 3D.
            </h1>
            <p className="editorial-lead">
              <strong>{PROFILE_META.fullName}</strong> (OOA) · Full-Stack Engineer focused on
              TypeScript, Node.js, Piscina worker pools, PostgreSQL &amp; Upstash Redis
              architecture, RAG pipelines, and leak-free Three.js runtimes.
            </p>

            <div className="tactile-cta-row">
              <a
                href={RESUME_PDF_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn primary"
              >
                RESUME (PDF) ↗
              </a>
              <a
                href={PROFILE_META.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn secondary"
              >
                GITHUB ↗
              </a>
              <button
                type="button"
                className="tactile-btn ghost mono"
                onClick={() => onAskPA("How is this Three.js 3D website built?")}
              >
                ASK MY AI ASSISTANT
              </button>
            </div>

            <div className="dev-quick-links mono" aria-label="Direct Recruiter Links">
              <a href={PROFILE_META.linkedinUrl} target="_blank" rel="noopener noreferrer">
                LINKEDIN ↗
              </a>
              <span aria-hidden="true">·</span>
              <a href={`mailto:${PROFILE_META.email}`}>{PROFILE_META.email}</a>
              <span aria-hidden="true">·</span>
              <a href="#section-dev-systems">SYSTEMS &amp; TRADE-OFFS &darr;</a>
            </div>
          </div>

          <div
            className={`three-anchor-box hero-anchor ${is2D ? "is-2d-mode" : ""}`}
            data-three-anchor="hero"
            aria-hidden={is2D ? undefined : true}
          >
            {is2D ? (
              <FallbackCenterpiece2D persona="developer" variant="hero" />
            ) : (
              <span className="anchor-hint mono">CLICK ANY 3D KEYCAP &middot; MECHANICAL AUDIO</span>
            )}
          </div>
        </div>
      </section>

      {/* BAND 2 (CHALK PAPER): Interactive 16-Module 3D Hardware Dock + Live Invariant Inspector */}
      <section
        id="section-dev-architecture"
        data-waypoint="true"
        className="chapter-band band-light dock-band"
      >
        <div className="band-inner dock-split">
          <div className="dock-inventory-col">
            <span className="chapter-index mono">[01] 16 MODULES · INTERACTIVE 3D DECK</span>
            <h2 className="section-display">ARCHITECTURE &amp; STACK</h2>
            <p className="editorial-sub">
              Press any 3D keycap in the dock—or select a subsystem below—to inspect its enforced
              invariant and code boundary.
            </p>

            {/* 5 Subsystem Selectors */}
            <div className="inventory-list" role="tablist" aria-label="Architecture Subsystems">
              {DEV_ARCH_NODES.map((node) => {
                const nodeTag = `node-${node.nodeIndex}`;
                const isSelected = activeNode.id === node.id;
                const isHot = hoveredPartId === nodeTag;
                return (
                  <button
                    key={node.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`inventory-row ${isSelected ? "is-selected" : ""} ${isHot ? "is-3d-hot" : ""}`}
                    onMouseEnter={() => {
                      soundEngine.playHoverTick();
                      setHoveredPartId(nodeTag);
                    }}
                    onMouseLeave={() => setHoveredPartId(null)}
                    onClick={() => {
                      soundEngine.playMechanicalClick();
                      setDevFocusedArchNode(node.nodeIndex);
                    }}
                  >
                    <span className="inv-num mono">0{node.nodeIndex + 1}</span>
                    <span className="inv-title">{node.title}</span>
                    <span className="inv-meta mono">{node.stackTags[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive 16-Key Chip Strip synced 1:1 with the 3D Keycaps */}
            <div className="key-chips-grid" aria-label="Interactive Stack Keycaps">
              {DEV_KEY_MODULES.map((mod) => {
                const isHot = hoveredPartId === mod.id;
                const isNodeActive = devFocusedArchNode === mod.archNodeIndex;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    className={`key-chip mono ${isHot ? "is-hot" : ""} ${isNodeActive ? "is-group" : ""}`}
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
                    {mod.title}
                  </button>
                );
              })}
            </div>

            {/* Live Invariant & Code Readout */}
            <article className="focused-readout dev-readout" role="tabpanel" aria-label={activeNode.title}>
              <div className="readout-head">
                <span className="mono readout-path">{activeNode.subsystem}</span>
                <h3>{activeNode.title}</h3>
              </div>
              <p>{activeNode.summary}</p>
              <div className="invariant-strip mono">
                <strong>INVARIANT:</strong> {activeNode.invariant}
              </div>
              <pre className="sharp-code-block">
                <code>{activeNode.codeSnippet}</code>
              </pre>
            </article>
          </div>

          {/* Sticky L-Bracketed Hardware Deck Dock */}
          <div className="dock-stage-col">
            <div
              className={`three-dock-frame ${is2D ? "is-2d-mode" : ""}`}
              data-three-anchor="dock"
            >
              <span className="dock-corner tl" aria-hidden="true" />
              <span className="dock-corner tr" aria-hidden="true" />
              <span className="dock-corner bl" aria-hidden="true" />
              <span className="dock-corner br" aria-hidden="true" />
              {is2D && <FallbackCenterpiece2D persona="developer" variant="dock" />}
              <div className="dock-frame-label mono">
                <span>16 KEYS · 5 BOUNDARIES</span>
                <span>{is2D ? "INTERACTIVE 2D" : "CLICK TO PRESS"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3 (MATTE INK, EXPLODED 3D KEYCAPS BOKEH BEHIND): 4-Part Engineering Case Studies */}
      <section
        id="section-dev-systems"
        data-waypoint="true"
        className="chapter-band band-dark"
      >
        <div className="band-inner">
          <span className="chapter-index mono">[02] ARCHITECTURE &amp; TRADE-OFFS</span>
          <h2 className="section-display">PRODUCTION SYSTEMS</h2>

          <div className="dev-systems-list">
            {DEV_SYSTEM_SPECS.map((sys, idx) => (
              <article key={sys.id} className="dev-system-card">
                <div className="dev-system-head">
                  <div>
                    <span className="row-index mono">0{idx + 1} · {sys.domain}</span>
                    <h3>{sys.name}</h3>
                    <div className="dev-tag-row mono">
                      {sys.tags.map((tag) => (
                        <span key={`${sys.id}-${tag}`} className="dev-stack-pill">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="dev-system-actions">
                    <a
                      href={sys.repoOrLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tactile-btn primary compact"
                    >
                      {sys.repoOrLiveLabel}
                    </a>
                    {sys.deepDive && (
                      <button
                        type="button"
                        className="tactile-btn secondary compact"
                        onClick={() => {
                          soundEngine.playMechanicalClick();
                          openDeepDive(sys.slug);
                        }}
                      >
                        TECHNICAL DEEP DIVE
                      </button>
                    )}
                  </div>
                </div>

                <div className="dev-arch-flow mono" aria-label="System Architecture Flow">
                  {sys.architectureFlow.map((step, stepIdx) => (
                    <React.Fragment key={`${sys.id}-flow-${step}`}>
                      <span className="dev-flow-node">{step}</span>
                      {stepIdx < sys.architectureFlow.length - 1 && (
                        <span className="dev-flow-arrow" aria-hidden="true">
                          &rarr;
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <div className="dev-breakdown-grid">
                  <div className="dev-breakdown-cell">
                    <span className="dev-cell-label mono">1. THE CONSTRAINT</span>
                    <p>{sys.constraint}</p>
                  </div>
                  <div className="dev-breakdown-cell">
                    <span className="dev-cell-label mono">2. SOLUTION &amp; EXECUTION</span>
                    <p>{sys.solution}</p>
                  </div>
                </div>

                <div className="dev-tradeoffs-block">
                  <span className="dev-cell-label mono">3. KEY TRADE-OFFS</span>
                  <ul className="dev-tradeoffs-list">
                    {sys.tradeoffs.map((tr) => (
                      <li key={tr.id}>
                        <strong>{tr.decision}:</strong> {tr.rationale}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="benchmark-line mono">
                  <strong>VERIFIED PROOF:</strong> {sys.benchmark}
                  {sys.measuredBenchmarks && sys.measuredBenchmarks.length > 0 && (
                    <span> · {sys.measuredBenchmarks.join(" · ")}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 3B (MATTE INK): Core / Production vs. Familiar Stack Summary (No Skill Bars) */}
      <section
        id="section-dev-benchmarks"
        data-waypoint="true"
        className="chapter-band band-dark dev-stack-band"
      >
        <div className="band-inner">
          <span className="chapter-index mono">[03] STACK MATRIX · ZERO SKILL BARS</span>
          <h2 className="section-display">CORE VS. FAMILIAR</h2>

          <div className="dev-stack-grid">
            {DEV_STACK_GROUPS.map((group) => (
              <section
                key={group.id}
                className={`dev-stack-card is-${group.tier}`}
                aria-label={group.category}
              >
                <span className="dev-tier-badge mono">{group.tierLabel}</span>
                <h3>{group.category}</h3>
                <ul className="dev-stack-items">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <strong>{item.name}</strong>
                      <span>{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 4 (CHALK PAPER): Peer Contact + Reassembled Finale */}
      <section
        id="section-dev-contact"
        data-waypoint="true"
        className="chapter-band band-light finale-band"
      >
        <div className="band-inner finale-split">
          <div className="finale-left">
            <span className="chapter-index mono">[04] PEER CHANNEL</span>
            <ContactForm
              persona="developer"
              heading="Talk systems, concurrency, or WebGL."
              subtext="Open to backend & full-stack engineering roles, architecture reviews, and hard systems problems."
              messagePlaceholder="Drop a repo, technical question, or role context..."
              submitLabel="POST /api/v1/contact →"
            />
          </div>

          <div className="finale-right">
            <div
              className={`three-footer-anchor ${is2D ? "is-2d-mode" : ""}`}
              data-three-anchor="footer"
              aria-hidden={is2D ? undefined : true}
            >
              {is2D && <FallbackCenterpiece2D persona="developer" variant="footer" />}
            </div>
            <div className="finale-punchline mono">PIECES &rarr; SYSTEM</div>
          </div>
        </div>
      </section>

      {/* Native HTML <dialog> Technical Deep Dive (URL-synced via ?persona=developer&project=<slug>) */}
      <dialog
        ref={dialogRef}
        className="dev-deepdive-dialog"
        aria-labelledby="deepdive-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          closeDeepDive();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeDeepDive();
          }
        }}
      >
        {activeProject && activeProject.deepDive && (
          <div className="dev-deepdive-shell">
            <header className="dev-deepdive-header">
              <div>
                <span className="dev-tier-badge mono">
                  {activeProject.deepDive.repoVisibility.toUpperCase()} · ?project=
                  {activeProject.slug}
                </span>
                <h2 id="deepdive-dialog-title">{activeProject.name}</h2>
              </div>
              <button
                type="button"
                className="tactile-btn secondary compact"
                onClick={closeDeepDive}
                aria-label="Close technical deep dive"
              >
                CLOSE [ESC]
              </button>
            </header>

            <div className="dev-deepdive-body">
              <div className="dev-arch-flow mono" aria-label="Architecture Flow">
                {activeProject.architectureFlow.map((step, stepIdx) => (
                  <React.Fragment key={`dlg-${activeProject.id}-${step}`}>
                    <span className="dev-flow-node">{step}</span>
                    {stepIdx < activeProject.architectureFlow.length - 1 && (
                      <span className="dev-flow-arrow" aria-hidden="true">
                        &rarr;
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="dev-deepdive-section">
                <span className="dev-cell-label mono">SYSTEM BOUNDARY &amp; FLOW</span>
                <p>{activeProject.deepDive.folderOrBoundaryNote}</p>
              </div>

              <div className="dev-deepdive-section">
                <span className="dev-cell-label mono">
                  {activeProject.deepDive.codeSnippetTitle.toUpperCase()}
                </span>
                <pre className="sharp-code-block">
                  <code>{activeProject.deepDive.codeSnippet}</code>
                </pre>
              </div>

              <div className="dev-deepdive-section">
                <span className="dev-cell-label mono">ARCHITECTURAL TRADE-OFFS</span>
                <ul className="dev-tradeoffs-list">
                  {activeProject.tradeoffs.map((tr) => (
                    <li key={`dlg-${tr.id}`}>
                      <strong>{tr.decision}:</strong> {tr.rationale}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <footer className="dev-deepdive-footer">
              <a
                href={activeProject.repoOrLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn primary compact"
              >
                {activeProject.repoOrLiveLabel}
              </a>
              <button
                type="button"
                className="tactile-btn ghost compact mono"
                onClick={closeDeepDive}
              >
                DONE
              </button>
            </footer>
          </div>
        )}
      </dialog>
    </main>
  );
};
