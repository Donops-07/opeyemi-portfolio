import React from "react";
import {
  CLIENT_CAPABILITIES,
  CLIENT_CASE_STUDIES,
  CLIENT_METRICS,
  CLIENT_PROCESS_STEPS,
  PROFILE_META,
} from "../../data/portfolio-content.js";
import { soundEngine } from "../../services/sound-engine.js";
import { useAppStore } from "../../store/app-store.js";
import { ContactForm } from "../ContactForm.js";
import { FallbackCenterpiece2D } from "../FallbackCenterpiece2D.js";
import { RecruiterBriefCard } from "../RecruiterBriefCard.js";
import { ScrapZeroRoiWidget } from "../ScrapZeroRoiWidget.js";
import { SiteStatusStrip } from "../SiteStatusStrip.js";

interface ClientViewProps {
  onAskPA?: (prompt: string) => void;
}

const CLIENT_NAV = [
  { id: "cn-services", label: "SERVICES", href: "#section-client-services" },
  { id: "cn-work", label: "WORK", href: "#section-client-cases" },
  { id: "cn-hiring", label: "HIRING", href: "#section-client-hiring" },
  { id: "cn-contact", label: "CONTACT", href: "#section-client-contact" },
] as const;

export const ClientView: React.FC<ClientViewProps> = () => {
  const { stage, selectedCaseId, hoveredPartId, setSelectedCaseId, setHoveredPartId } =
    useAppStore();
  const is2D = stage === "FALLBACK_2D";

  const activeCase =
    CLIENT_CASE_STUDIES.find((c) => c.id === selectedCaseId) ?? CLIENT_CASE_STUDIES[0];

  return (
    <main className="editorial-main theme-surface-client" aria-label="Clients and Hiring Portfolio">
      <SiteStatusStrip
        persona="client"
        contactHref="#section-client-contact"
        navLinks={CLIENT_NAV}
      />

      {/* BAND 1 (WARM PAPER): Clear Human Introduction + Static Portrait & Quick-Facts Card */}
      <section
        id="section-client-hero"
        data-waypoint="true"
        className="chapter-band band-light hero-band client-intro-hero"
      >
        <div className="band-inner client-hero-grid">
          <div className="hero-copy-col">
            <span className="chapter-index mono">
              {PROFILE_META.location.toUpperCase()}
            </span>
            <h1 className="client-intro-display">
              Websites, portals &amp;
              <br />
              custom web apps.
            </h1>
            <p className="editorial-lead">
              Hi, I&apos;m <strong>{PROFILE_META.fullName}</strong> (OOA)—a full-stack software
              engineer. Whether you need a business website, an e-commerce store, a school or
              organization portal, or a custom workflow tool—or you&apos;re hiring for a software
              engineering team—you&apos;re in the right place.
            </p>

            {/* Strict 2-Button Hero CTA Discipline */}
            <div className="tactile-cta-row">
              <a href="#section-client-services" className="tactile-btn primary">
                START A PROJECT &rarr;
              </a>
              <a href="#section-client-hiring" className="tactile-btn secondary">
                HIRING? VIEW BRIEF &darr;
              </a>
            </div>
          </div>

          {/* Crisp Static Portrait + Quick-Facts Card (Zero floating 3D table in Hero) */}
          <aside className="client-portrait-card" aria-label="Opeyemi Quick Overview">
            <figure className="client-portrait-figure">
              <img
                src="/PXL_20260928_160014479.PORTRAIT~2.jpg"
                alt={`Portrait of ${PROFILE_META.fullName}`}
                className="client-portrait-img"
                decoding="async"
              />
            </figure>
            <div className="client-facts-grid">
              {CLIENT_METRICS.map((metric) => (
                <div key={metric.id} className="client-fact-cell" title={metric.detail}>
                  <strong>{metric.value}</strong>
                  <span className="mono">{metric.label}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* BAND 2 (SOFT ELEVATED PAPER): Distinct 2x2 Modular Service Cards Grid */}
      <section
        id="section-client-services"
        data-waypoint="true"
        className="chapter-band client-services-band"
      >
        <div className="band-inner">
          <div className="section-intro-bar">
            <div>
              <span className="chapter-index mono">[01] WHAT I CAN BUILD FOR YOU</span>
              <h2 className="section-display">SERVICES &amp; CAPABILITIES</h2>
            </div>
            <p className="editorial-sub">
              Clear scope, realistic timelines, and software built around how your business or
              organization actually operates.
            </p>
          </div>

          <div className="capability-grid">
            {CLIENT_CAPABILITIES.map((cap) => (
              <article key={cap.id} className="capability-card">
                <div className="capability-head mono">
                  <span className="capability-tag">{cap.tag}</span>
                  <span className="capability-time">{cap.timeline}</span>
                </div>
                <h3>{cap.title}</h3>
                <p>{cap.description}</p>
                <ul className="capability-list">
                  {cap.deliverables.map((item) => (
                    <li key={`${cap.id}-${item}`}>{item}</li>
                  ))}
                </ul>
                <div className="capability-foot">
                  {cap.proofUrl && cap.proofLabel ? (
                    <a
                      href={cap.proofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mono inline-text-link"
                    >
                      {cap.proofLabel}
                    </a>
                  ) : (
                    <span className="mono capability-avail">AVAILABLE FOR NEW BUILDS</span>
                  )}
                  <a href="#section-client-contact" className="mono capability-cta">
                    DISCUSS SCOPE &rarr;
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 3 (HIGH-CONTRAST DARK INK): Proof of Work (3D ScrapZero Dock Scoped Strictly Here) */}
      <section
        id="section-client-cases"
        data-waypoint="true"
        className="chapter-band band-dark dock-band"
      >
        <div className="band-inner dock-split">
          <div className="dock-inventory-col">
            <span className="chapter-index mono">[02] PROOF OF WORK · LIVE SHIPPED PROJECTS</span>
            <h2 className="section-display">SELECTED CASE STUDIES</h2>
            <p className="editorial-sub">
              Real products built for businesses, institutions, and everyday users. Select a project
              below to inspect the problem and outcome.
            </p>

            <div className="inventory-list" role="tablist" aria-label="Client Case Studies">
              {CLIENT_CASE_STUDIES.map((cs, idx) => {
                const isSelected = activeCase.id === cs.id;
                const isHovered = hoveredPartId === cs.id;
                return (
                  <button
                    key={cs.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`inventory-row ${isSelected ? "is-selected" : ""} ${isHovered ? "is-3d-hot" : ""}`}
                    onMouseEnter={() => {
                      soundEngine.playHoverTick();
                      setHoveredPartId(cs.id);
                    }}
                    onMouseLeave={() => setHoveredPartId(null)}
                    onClick={() => {
                      soundEngine.playMetallicSnap();
                      setSelectedCaseId(cs.id);
                    }}
                  >
                    <span className="inv-num mono">0{idx + 1}</span>
                    <span className="inv-title">{cs.client}</span>
                    <span className="inv-meta mono">{cs.impactBadge}</span>
                  </button>
                );
              })}
            </div>

            <article className="focused-readout" role="tabpanel" aria-label={activeCase.title}>
              <div className="readout-head">
                <h3>{activeCase.title}</h3>
                <span className="readout-highlight mono">{activeCase.roiHighlight}</span>
              </div>
              <p>{activeCase.businessProblem}</p>
              <p className="readout-outcome">{activeCase.deliveredOutcome}</p>

              {/* Scoped strictly to ScrapZero so other case studies stay uncluttered */}
              {activeCase.id === "case-scrapzero" && <ScrapZeroRoiWidget />}

              <div className="readout-links">
                {activeCase.liveUrl && (
                  <a
                    href={activeCase.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn primary compact"
                  >
                    OPEN LIVE PRODUCT ↗
                  </a>
                )}
                {activeCase.secondaryUrl && activeCase.secondaryLabel && (
                  <a
                    href={activeCase.secondaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn secondary compact"
                  >
                    {activeCase.secondaryLabel.toUpperCase()} ↗
                  </a>
                )}
              </div>
            </article>
          </div>

          {/* Sticky L-Bracketed 3D Proof Dock (ScrapZero Cutting Table anchored strictly here) */}
          <div className="dock-stage-col">
            <div
              className={`three-dock-frame ${is2D ? "is-2d-mode" : ""}`}
              data-three-anchor="dock"
            >
              <span className="dock-corner tl" aria-hidden="true" />
              <span className="dock-corner tr" aria-hidden="true" />
              <span className="dock-corner bl" aria-hidden="true" />
              <span className="dock-corner br" aria-hidden="true" />
              {is2D && <FallbackCenterpiece2D persona="client" variant="dock" />}
              <div className="dock-frame-label mono">
                <span>INTERACTIVE PROJECT TRAY · SCRAPZERO</span>
                <span>{is2D ? "2D VIEW" : "CLICK ANY PANEL"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4 (WARM SAND EXECUTIVE DOSSIER): Dedicated 15-Second Recruiter & Hiring Brief */}
      <section
        id="section-client-hiring"
        data-waypoint="true"
        className="chapter-band client-hiring-band"
      >
        <div className="band-inner">
          <div className="section-intro-bar">
            <div>
              <span className="chapter-index mono">[03] FOR RECRUITERS &amp; HIRING TEAMS</span>
              <h2 className="section-display">HIRING BRIEF</h2>
            </div>
            <p className="editorial-sub">
              Hiring for a Full-Stack or Backend Software Engineer? Here is a fast, verified summary
              with direct links to my Resume PDF, GitHub, and LinkedIn.
            </p>
          </div>

          <RecruiterBriefCard />
        </div>
      </section>

      {/* BAND 5 (DARK INK): Simple 3-Step Process + Direct Contact Form with Project vs. Hiring Toggle */}
      <section
        id="section-client-contact"
        data-waypoint="true"
        className="chapter-band band-dark client-contact-band"
      >
        <div className="band-inner client-contact-split">
          <div className="client-process-col">
            <span className="chapter-index mono">[04] HOW WE WORK</span>
            <h2 className="section-display">SIMPLE PROCESS. CLEAR DELIVERY.</h2>
            <p className="editorial-sub">
              Whether you&apos;re scoping a new business build or reaching out about an engineering
              role, you get direct communication and a reply within 24 hours.
            </p>

            <ol className="client-process-list">
              {CLIENT_PROCESS_STEPS.map((item) => (
                <li key={item.id} className="client-process-item">
                  <span className="process-num mono">{item.step}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="client-form-col">
            <ContactForm
              persona="client"
              showIntentToggle
              heading="Let's get started."
              subtext="Pick whether you're reaching out for a client project or a hiring opportunity."
              messagePlaceholder="What are we building (website, e-commerce, portal, custom tool), and what timeline are you targeting?"
              submitLabel="SEND MESSAGE →"
            />
          </div>
        </div>
      </section>
    </main>
  );
};
