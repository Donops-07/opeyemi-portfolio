import React, { useState } from "react";
import {
  CASUAL_HIGHLIGHTS,
  CASUAL_NOW_ITEMS,
  CASUAL_STORY_CHAPTERS,
  PROFILE_META,
} from "../../data/portfolio-content.js";
import { ContactForm } from "../ContactForm.js";
import { SiteStatusStrip } from "../SiteStatusStrip.js";

interface CasualViewProps {
  onAskPA?: (prompt: string) => void;
}

const CASUAL_NAV = [
  { id: "vn-story", label: "STORY", href: "#section-casual-story" },
  { id: "vn-community", label: "COMMUNITY", href: "#section-casual-community" },
  { id: "vn-hi", label: "SAY HI", href: "#section-casual-connect" },
] as const;

export const CasualView: React.FC<CasualViewProps> = () => {
  const [missingImages, setMissingImages] = useState<Record<string, boolean>>({});

  const markImageMissing = (chapterId: string) => {
    setMissingImages((prev) => (prev[chapterId] ? prev : { ...prev, [chapterId]: true }));
  };
  return (
    <main className="editorial-main theme-surface-casual" aria-label="Casual Visitor Story">
      <SiteStatusStrip
        persona="casual"
        contactHref="#section-casual-connect"
        navLinks={CASUAL_NAV}
      />

      {/* BAND 1 (WARM CREAM PAPER): Crisp Editorial Portrait Hero (Flat, Framed, Zero Floating Slabs) */}
      <section
        id="section-casual-hero"
        data-waypoint="true"
        className="chapter-band band-light hero-band casual-magazine-hero"
      >
        <div className="band-inner casual-hero-grid">
          <div className="hero-copy-col">
            <span className="chapter-index mono">
              [00] HELLO FROM {PROFILE_META.location.toUpperCase()}
            </span>
            <h1 className="giant-display">
              CURIOSITY.
              <br />
              PEOPLE. CRAFT.
            </h1>
            <p className="editorial-lead">
              Hey, I&apos;m <strong>{PROFILE_META.shortName}</strong> ({PROFILE_META.initials}).
              I&apos;m a 300-level Computer Science student and Academic Director II at FOCITSA
              (Osun State University), heading toward Artificial Intelligence—while teaching peers
              and building practical software for everyday problems.
            </p>

            <div className="tactile-cta-row">
              <a href="#section-casual-story" className="tactile-btn primary">
                READ MY STORY &rarr;
              </a>
            </div>
          </div>

          <figure className="casual-hero-portrait">
            <img
              src="/PXL_20260928_160014479.PORTRAIT~2.jpg"
              alt={`Portrait of ${PROFILE_META.fullName}`}
              className="casual-portrait-img"
              decoding="async"
            />
            <figcaption className="casual-portrait-caption">
              <div>
                <strong>{PROFILE_META.fullName}</strong>
                <span className="mono">CS STUDENT · FOCITSA · OSOGBO &amp; LAGOS</span>
              </div>
              <div className="casual-hero-socials mono">
                <a href={PROFILE_META.twitterUrl} target="_blank" rel="noopener noreferrer">
                  X ↗
                </a>
                <a href={PROFILE_META.instagramUrl} target="_blank" rel="noopener noreferrer">
                  IG ↗
                </a>
                <a href={PROFILE_META.linkedinUrl} target="_blank" rel="noopener noreferrer">
                  IN ↗
                </a>
                <a href={PROFILE_META.githubUrl} target="_blank" rel="noopener noreferrer">
                  GH ↗
                </a>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* BAND 2 (WARM EDITORIAL BENTO): Real Photography + Story Grid (Sharp & Grounded) */}
      <section
        id="section-casual-story"
        data-waypoint="true"
        className="chapter-band casual-bento-band"
      >
        <div className="band-inner">
          <div className="section-intro-bar">
            <div>
              <span className="chapter-index mono">[01] LIFE OUTSIDE THE CODE</span>
              <h2 className="section-display">THE JOURNEY SO FAR</h2>
            </div>
            <p className="editorial-sub">
              Four real snapshots from campus lectures, lab sessions, and building practical tools
              for people around me.
            </p>
          </div>

          <div className="casual-bento-grid">
            {CASUAL_STORY_CHAPTERS.map((chap, idx) => (
              <article
                key={chap.id}
                className={`casual-story-card ${idx === 0 || idx === 3 ? "is-featured" : ""}`}
              >
                <div className="casual-story-media">
                  {missingImages[chap.id] ? (
                    <div
                      className="casual-story-visual-fallback"
                      role="img"
                      aria-label={chap.imageAlt}
                    >
                      <div className="scrapzero-schematic-grid" aria-hidden="true">
                        <span className="sz-pane sz-pane-lg mono">SCRAPZERO · MUYTECH</span>
                        <span className="sz-pane sz-pane-sm mono">SHEET A</span>
                        <span className="sz-pane sz-pane-md mono">PRINTABLE CUT-SHEET</span>
                        <span className="sz-pane sz-pane-sm mono">EXACT FIT</span>
                      </div>
                    </div>
                  ) : (
                    <img
                      src={chap.image}
                      alt={chap.imageAlt}
                      loading="lazy"
                      decoding="async"
                      onError={() => markImageMissing(chap.id)}
                    />
                  )}
                  <span className="casual-chapter-pill mono">CHAPTER {chap.number}</span>
                </div>
                <div className="casual-story-body">
                  <h3>{chap.title}</h3>
                  <p className="casual-story-caption">{chap.caption}</p>
                  <p className="casual-story-text">{chap.story}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 3 (DEEP ESPRESSO + TERRACOTTA): Community, Teaching & "Now" Board */}
      <section
        id="section-casual-community"
        data-waypoint="true"
        className="chapter-band band-dark casual-community-band"
      >
        <div className="band-inner">
          <span className="chapter-index mono">[02] COMMUNITY, TEACHING &amp; PROJECTS</span>
          <h2 className="section-display">WHAT KEEPS ME GOING</h2>

          <div className="casual-highlights-grid">
            {CASUAL_HIGHLIGHTS.map((item) => (
              <article key={item.id} className="casual-highlight-card">
                <span className="casual-eyebrow mono">{item.eyebrow}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                {item.linkUrl && item.linkLabel && (
                  <a
                    href={item.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mono inline-text-link"
                  >
                    {item.linkLabel}
                  </a>
                )}
              </article>
            ))}
          </div>

          {/* "Currently Exploring" / Now Strip */}
          <div className="casual-now-board" aria-label="What Opeyemi is focused on now">
            <span className="casual-now-heading mono">CURRENTLY FOCUSED ON</span>
            <div className="casual-now-grid">
              {CASUAL_NOW_ITEMS.map((item) => (
                <div key={item.id} className="casual-now-item">
                  <span className="mono">{item.label}</span>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4 (WARM PAPER COMPACT FINALE): Say Hello + Direct Socials */}
      <section
        id="section-casual-connect"
        data-waypoint="true"
        className="chapter-band band-light casual-connect-band"
      >
        <div className="band-inner casual-connect-split">
          <div className="casual-connect-form">
            <span className="chapter-index mono">[03] SAY HELLO</span>
            <ContactForm
              persona="casual"
              heading="Drop a note or ask about learning."
              subtext="Whether you're a student, a fellow maker, or just stopped by to explore—I read every message personally."
              messagePlaceholder="Say hi, ask about peer tutorials, or share what you're working on..."
              submitLabel="SEND NOTE →"
            />
          </div>

          <aside className="casual-socials-card" aria-label="Social Links">
            <span className="chapter-index mono">FIND ME ONLINE</span>
            <h3>Let&apos;s stay connected.</h3>
            <p className="editorial-sub">
              I share study resources, tech opportunities, and behind-the-scenes updates on what
              I&apos;m building.
            </p>
            <div className="casual-social-list mono">
              <a href={PROFILE_META.githubUrl} target="_blank" rel="noopener noreferrer">
                <span>GITHUB</span>
                <span>{`@${PROFILE_META.handle} ↗`}</span>
              </a>
              <a href={PROFILE_META.linkedinUrl} target="_blank" rel="noopener noreferrer">
                <span>LINKEDIN</span>
                <span>opeyemi-ogunshina ↗</span>
              </a>
              <a href={PROFILE_META.twitterUrl} target="_blank" rel="noopener noreferrer">
                <span>X / TWITTER</span>
                <span>@Ogunshina052776 ↗</span>
              </a>
              <a href={PROFILE_META.instagramUrl} target="_blank" rel="noopener noreferrer">
                <span>INSTAGRAM</span>
                <span>@ogunshina07 ↗</span>
              </a>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
};
