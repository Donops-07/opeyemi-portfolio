import React, { useEffect, useState } from "react";
import type { ClientPersona } from "../types/portfolio.js";

interface SiteStatusStripProps {
  persona: ClientPersona;
  contactHref: string;
  navLinks: readonly { id: string; label: string; href: string }[];
}

function getWatTime(): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return new Date().toLocaleTimeString([], { hour12: false });
  }
}

export const SiteStatusStrip: React.FC<SiteStatusStripProps> = ({
  persona,
  contactHref,
  navLinks,
}) => {
  const [clock, setClock] = useState<string>(() => getWatTime());

  useEffect(() => {
    const id = window.setInterval(() => setClock(getWatTime()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const personaTag =
    persona === "client"
      ? "CLIENTS & HIRING"
      : persona === "developer"
      ? "DEVELOPER"
      : "VISITOR";

  const ctaLabel = persona === "casual" ? "SAY HELLO" : "ENQUIRY";

  return (
    <header className="editorial-topbar">
      <div className="topbar-left">
        <span className="topbar-wordmark mono">&lt;Opeyemi/A&gt;</span>
        <span className="topbar-tag mono">{personaTag}</span>
      </div>

      <nav className="topbar-links" aria-label="Section Navigation">
        {navLinks.map((link) => (
          <a key={link.id} href={link.href} className="topbar-link mono">
            {link.label}
          </a>
        ))}
      </nav>

      <div className="topbar-right">
        <span className="topbar-clock mono">WAT {clock}</span>
        <a href={contactHref} className="topbar-cta mono">
          {ctaLabel}
        </a>
      </div>
    </header>
  );
};
