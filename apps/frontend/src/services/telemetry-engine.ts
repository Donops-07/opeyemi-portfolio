import type { ClientPersona, ProactiveNudge } from "../types/portfolio.js";

interface DwellRule {
  sectionId: string;
  selector: string;
  dwellMs: number;
  message: string;
  suggestedReplies: readonly string[];
}

const PERSONA_DWELL_RULES: Record<ClientPersona, readonly DwellRule[]> = {
  client: [
    {
      sectionId: "section-client-services",
      selector: "#section-client-services",
      dwellMs: 7000,
      message:
        "Exploring services? Ask me about timelines for a business website, e-commerce store, school portal, or custom workflow tool.",
      suggestedReplies: [
        "What engagement models does Ope offer?",
        "How does ScrapZero work?",
      ],
    },
    {
      sectionId: "section-client-cases",
      selector: "#section-client-cases",
      dwellMs: 8000,
      message:
        "Reviewing shipped work? I can walk through ScrapZero, RightAware.ng, kacfirms.com, or the FOCITSA portal.",
      suggestedReplies: [
        "How does ScrapZero work?",
        "Book a project inquiry",
      ],
    },
    {
      sectionId: "section-client-hiring",
      selector: "#section-client-hiring",
      dwellMs: 7000,
      message:
        "Reviewing Opeyemi for an engineering role? Ask me about his backend stack, SIWES placement, or FOCITSA leadership.",
      suggestedReplies: [
        "Tell me about Opeyemi's experience",
        "Book a project inquiry",
      ],
    },
    {
      sectionId: "section-client-contact",
      selector: "#section-client-contact",
      dwellMs: 6500,
      message:
        "Ready to scope a project or discuss a role? Use the toggle to pick Client Project or Hiring / Role.",
      suggestedReplies: [
        "What engagement models does Ope offer?",
        "How was this 3D website built?",
      ],
    },
  ],
  developer: [
    {
      sectionId: "section-dev-architecture",
      selector: "#section-dev-architecture",
      dwellMs: 7000,
      message:
        "Inspecting the 3D topology? Ask me how the imperative Three.js SceneEngine avoids React frame-loop churn or how check-state-boundary.mjs enforces Redis isolation.",
      suggestedReplies: [
        "How is this Three.js 3D website built?",
        "Inspect the Redis state boundary",
      ],
    },
    {
      sectionId: "section-dev-systems",
      selector: "#section-dev-systems",
      dwellMs: 8000,
      message:
        "Deep-diving into production systems? Want the breakdown on ScrapZero's Piscina workers or FOCIT LMS (PostgreSQL on Neon + Moodle BFF)?",
      suggestedReplies: [
        "Explain Piscina zero-kerf glass offload",
        "How is the FOCIT LMS architected?",
      ],
    },
    {
      sectionId: "section-dev-benchmarks",
      selector: "#section-dev-benchmarks",
      dwellMs: 7500,
      message:
        "Reviewing the stack? Query any module—from Node.js RAG in the WhatsApp Socratic Tutor to off-thread Hashcash PoW.",
      suggestedReplies: [
        "Explain WhatsApp Socratic RAG",
        "Connect with Opeyemi on GitHub",
      ],
    },
  ],
  casual: [
    {
      sectionId: "section-casual-story",
      selector: "#section-casual-story",
      dwellMs: 7500,
      message:
        "Enjoying Opeyemi's story? Ask me about building ScrapZero for glass fabricators in Lagos—or how this 3D studio works!",
      suggestedReplies: [
        "Tell me about ScrapZero",
        "How does this 3D website work?",
      ],
    },
    {
      sectionId: "section-casual-community",
      selector: "#section-casual-community",
      dwellMs: 8000,
      message:
        "Curious about FOCITSA at Osun State University, peer STEM tutorials, or the WhatsApp AI study tutor that guides instead of giving cheats?",
      suggestedReplies: [
        "Tell me about FOCITSA & teaching",
        "Tell me about the WhatsApp AI tutor",
      ],
    },
    {
      sectionId: "section-casual-connect",
      selector: "#section-casual-connect",
      dwellMs: 6500,
      message:
        "Thinking about saying hello or asking about peer tutorials? Drop a quick note below—Opeyemi reads every message personally.",
      suggestedReplies: [
        "Tell me Opeyemi's story",
        "How does this 3D website work?",
      ],
    },
  ],
};

export interface ActivityTelemetryCallbacks {
  onSectionChange: (sectionId: string) => void;
  onProactiveNudge: (nudge: ProactiveNudge) => void;
  canInterrupt: () => boolean;
}

/**
 * Zero-Token Local Activity Telemetry Engine.
 * Monitors section scroll/dwell and idle hesitation with strict cooldowns,
 * session caps, and automatic suppression while typing or hidden.
 */
export class ActivityTelemetryEngine {
  private static readonly COOLDOWN_MS = 32000;
  private static readonly MAX_NUDGES_PER_PERSONA = 4;
  private static readonly MIN_SCROLL_Y_FOR_NUDGE = 160;

  private readonly persona: ClientPersona;
  private readonly callbacks: ActivityTelemetryCallbacks;
  private observer: IntersectionObserver | null = null;
  private dwellTimers = new Map<string, number>();
  private triggeredSections = new Set<string>();
  private nudgeCount = 0;
  private lastNudgeTs = 0;
  private idleTimer: number | null = null;
  private isDisposed = false;

  constructor(persona: ClientPersona, callbacks: ActivityTelemetryCallbacks) {
    this.persona = persona;
    this.callbacks = callbacks;
    this.attachObservers();
    this.scheduleIdleCheck();
  }

  private attachObservers(): void {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;

    const sectionEls = Array.from(document.querySelectorAll<HTMLElement>("section[data-waypoint]"));
    if (sectionEls.length === 0) return;

    this.observer = new IntersectionObserver(
      (entries) => {
        if (this.isDisposed) return;

        let mostVisible: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          const sectionId = entry.target.id;
          if (!sectionId) continue;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            if (!mostVisible || entry.intersectionRatio > mostVisible.intersectionRatio) {
              mostVisible = entry;
            }
            this.startDwell(sectionId);
          } else {
            this.cancelDwell(sectionId);
          }
        }

        if (mostVisible?.target.id) {
          this.callbacks.onSectionChange(mostVisible.target.id);
        }
      },
      { threshold: [0.35, 0.6] }
    );

    for (const el of sectionEls) {
      this.observer.observe(el);
    }
  }

  private hasScrolledPastHero(): boolean {
    return typeof window !== "undefined" && window.scrollY >= ActivityTelemetryEngine.MIN_SCROLL_Y_FOR_NUDGE;
  }

  private scheduleIdleCheck(): void {
    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      if (this.isDisposed) return;
      if (
        this.nudgeCount === 0 &&
        !document.hidden &&
        this.hasScrolledPastHero() &&
        this.callbacks.canInterrupt()
      ) {
        const firstRule = PERSONA_DWELL_RULES[this.persona][0];
        if (firstRule && !this.triggeredSections.has("idle-intro")) {
          this.triggeredSections.add("idle-intro");
          this.nudgeCount++;
          this.lastNudgeTs = Date.now();
          this.callbacks.onProactiveNudge({
            id: `nudge-idle-${Date.now()}`,
            sectionId: firstRule.sectionId,
            message: firstRule.message,
            suggestedReplies: firstRule.suggestedReplies,
          });
        }
      }
    }, 14000);
  }

  private startDwell(sectionId: string): void {
    if (this.triggeredSections.has(sectionId) || this.dwellTimers.has(sectionId)) return;
    if (this.nudgeCount >= ActivityTelemetryEngine.MAX_NUDGES_PER_PERSONA) return;

    const rule = PERSONA_DWELL_RULES[this.persona].find((r) => r.sectionId === sectionId);
    if (!rule) return;

    const timerId = window.setTimeout(() => {
      this.dwellTimers.delete(sectionId);
      this.evaluateAndTrigger(rule);
    }, rule.dwellMs);

    this.dwellTimers.set(sectionId, timerId);
  }

  private cancelDwell(sectionId: string): void {
    const timer = this.dwellTimers.get(sectionId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      this.dwellTimers.delete(sectionId);
    }
  }

  private evaluateAndTrigger(rule: DwellRule): void {
    if (this.isDisposed || document.hidden) return;
    if (!this.hasScrolledPastHero()) return;
    if (this.nudgeCount >= ActivityTelemetryEngine.MAX_NUDGES_PER_PERSONA) return;
    if (Date.now() - this.lastNudgeTs < ActivityTelemetryEngine.COOLDOWN_MS) return;
    if (!this.callbacks.canInterrupt()) return;

    this.triggeredSections.add(rule.sectionId);
    this.nudgeCount++;
    this.lastNudgeTs = Date.now();

    this.callbacks.onProactiveNudge({
      id: `nudge-${rule.sectionId}-${Date.now()}`,
      sectionId: rule.sectionId,
      message: rule.message,
      suggestedReplies: rule.suggestedReplies,
    });
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    for (const timer of this.dwellTimers.values()) {
      window.clearTimeout(timer);
    }
    this.dwellTimers.clear();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
}
