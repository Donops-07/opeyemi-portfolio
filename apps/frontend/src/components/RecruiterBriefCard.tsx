import React from "react";
import { PROFILE_META, RECRUITER_BRIEF } from "../data/portfolio-content.js";

/**
 * Self-contained two-column Executive Dossier for Recruiters & Hiring Managers.
 * Pulls strictly verified facts from OWNER_PROFILE via RECRUITER_BRIEF.
 */
export const RecruiterBriefCard: React.FC = () => {
  return (
    <div className="recruiter-dossier">
      <div className="dossier-col dossier-main">
        <div className="dossier-meta-grid">
          <div className="dossier-meta-item">
            <span className="dossier-label mono">TARGET ROLE</span>
            <strong>{RECRUITER_BRIEF.targetRole}</strong>
          </div>
          <div className="dossier-meta-item">
            <span className="dossier-label mono">LOCATION</span>
            <strong>{RECRUITER_BRIEF.location}</strong>
          </div>
          <div className="dossier-meta-item">
            <span className="dossier-label mono">EDUCATION</span>
            <strong>{RECRUITER_BRIEF.education}</strong>
          </div>
          <div className="dossier-meta-item">
            <span className="dossier-label mono">CAMPUS LEADERSHIP</span>
            <strong>{RECRUITER_BRIEF.academicRole}</strong>
          </div>
        </div>

        <div className="dossier-experience">
          <span className="dossier-label mono">EXPERIENCE &amp; PRODUCTION TRACK RECORD</span>
          <ul className="dossier-exp-list">
            {RECRUITER_BRIEF.highlights.map((item) => (
              <li key={item.id}>
                <strong>{item.org}</strong>
                <p>{item.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside className="dossier-col dossier-side" aria-label="Recruiter Quick Actions and Stack">
        <div className="dossier-actions-block">
          <span className="dossier-label mono">DIRECT RECRUITER LINKS</span>
          <div className="dossier-btn-stack">
            <a
              href={RECRUITER_BRIEF.resumePdfPath}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn primary"
            >
              <span>RESUME (PDF)</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a
              href={PROFILE_META.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn secondary"
            >
              <span>{`GITHUB (@${PROFILE_META.handle})`}</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a
              href={PROFILE_META.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn ghost mono"
            >
              <span>LINKEDIN PROFILE</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a href={`mailto:${PROFILE_META.email}`} className="tactile-btn ghost mono">
              <span>{PROFILE_META.email}</span>
            </a>
          </div>
        </div>

        <div className="dossier-stack-block">
          <span className="dossier-label mono">CORE PRODUCTION STACK</span>
          <div className="dossier-stack-groups">
            {RECRUITER_BRIEF.stackGroups.map((group) => (
              <div key={group.id} className="dossier-stack-group">
                <span className="dossier-group-title mono">{group.label.toUpperCase()}</span>
                <div className="dossier-stack-pills mono">
                  {group.items.map((tech) => (
                    <span key={`${group.id}-${tech}`} className="dossier-pill">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
