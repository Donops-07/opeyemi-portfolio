import { OWNER_PROFILE, PROFILE_CACHE_VERSION } from "@portfolio/shared";
import type { ClientPersona } from "../types/portfolio.js";

export interface LocalPAResolution {
  matched: boolean;
  dialogue: string;
  targetSelector?: string;
  focusArchNodeIndex?: number;
  suggestedReplies: readonly string[];
}

interface TopicEntry {
  id: string;
  /** Matched with whole-word / phrase boundaries to prevent substring false positives */
  keywords: readonly string[];
  responses: Record<
    ClientPersona,
    {
      dialogue: string;
      targetSelector?: string;
      focusArchNodeIndex?: number;
      suggestedReplies: readonly string[];
    }
  >;
}

const { identity, projects } = OWNER_PROFILE;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(normalizedQuery: string, keyword: string): boolean {
  const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(keyword)}(?:$|[^a-z0-9])`, "i");
  return pattern.test(normalizedQuery);
}

/**
 * Ordered from highest-specificity intents to generic bio/contact fallbacks
 * so queries like "What services does Opeyemi offer?" never accidentally trigger bio.
 */
const TOPICS: readonly TopicEntry[] = [
  {
    id: "services-capabilities",
    keywords: [
      "services",
      "service",
      "what can you build",
      "what does opeyemi offer",
      "what do you offer",
      "offer",
      "pricing",
      "sprint",
      "sprints",
      "engagement",
      "models",
      "ecommerce",
      "e-commerce",
      "shopify",
      "online store",
      "storefront",
      "booking",
      "website",
      "school portal",
      "web app",
    ],
    responses: {
      client: {
        dialogue:
          "Opeyemi builds four core types of projects: Business & Corporate Websites (2–3 weeks), E-Commerce & Booking Platforms (3–5 weeks), School/Faculty & Organization Portals (3–6 weeks), and Custom Business Tools & AI Assistants (3–6 weeks). E-commerce builds are available for new projects; live proof includes Kolawole & Co., FOCITSA, RightAware.ng, and ScrapZero.",
        targetSelector: "#section-client-services",
        suggestedReplies: [
          "How does ScrapZero work?",
          "Tell me about Opeyemi's experience",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "Opeyemi delivers corporate websites, e-commerce/booking platforms, institutional portals (like FOCITSA/LMS), and off-thread custom workflow engines (like ScrapZero). For technical deep dives, check the Production Systems section.",
        targetSelector: "#section-dev-systems",
        suggestedReplies: [
          "Explain Piscina zero-kerf glass offload",
          "How is the FOCIT LMS architected?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          "Opeyemi builds business websites, online stores, school portals, and simple custom tools like ScrapZero in Lagos and RightAware.ng.",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me Opeyemi's story",
          "Tell me about FOCITSA & teaching",
        ],
      },
    },
  },
  {
    id: "hiring-recruiter",
    keywords: [
      "hire",
      "hiring",
      "recruiter",
      "resume",
      "cv",
      "role",
      "job",
      "internship",
      "experience",
      "education",
      "linkedin",
      "available",
      "full-time",
    ],
    responses: {
      client: {
        dialogue:
          `I've scrolled you to the Hiring Brief. ${identity.shortName} is a Full-Stack & Backend Systems Engineer (${identity.education}, ${identity.academicRole}) with production delivery at Muytech Aluminium, two internships at Community Innovation Hub in Lagos (ESI 2025 & SIWES I 2026), and BeTechified Backend Bootcamp training. Direct Resume (PDF), GitHub, LinkedIn, and email links are right there.`,
        targetSelector: "#section-client-hiring",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "How does ScrapZero work?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `Direct Resume (PDF), GitHub (@${identity.handle}), LinkedIn, and email links sit right at the top of this page. For production trade-offs and sanitized snippets, inspect Production Systems or open a Technical Deep Dive modal.`,
        targetSelector: "#section-dev-hero",
        suggestedReplies: [
          "Explain Piscina zero-kerf glass offload",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          "Opeyemi is a 300-level Computer Science student at UNIOSUN who completed a backend engineering bootcamp and two internships at Community Innovation Hub in Lagos (ESI in 2025 and SIWES I in 2026). Drop a note below if you want to connect!",
        targetSelector: "#section-casual-connect",
        suggestedReplies: [
          "Tell me Opeyemi's story",
          "Tell me about FOCITSA & teaching",
        ],
      },
    },
  },
  {
    id: "scrapzero",
    keywords: [
      "scrapzero",
      "muytech",
      "aluminium",
      "aluminum",
      "glass",
      "guillotine",
      "kerf",
      "squaring",
      "pdfmake",
      "piscina",
      "cut-sheet",
      "cutting",
    ],
    responses: {
      client: {
        dialogue:
          `ScrapZero (${projects.scrapzero.liveUrl}) is a web tool built for glass and aluminium fabricators at Muytech Aluminium in Ipaja, Lagos. It calculates glass-cutting layouts in seconds and exports printable workshop sheets to cut down manual errors and waste.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "Tell me about Opeyemi's experience",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "ScrapZero offloads 2D guillotine glass-cutting heuristics into Node.js Piscina worker threads, backed by Upstash Redis caching and pdfmake cut-sheet generation. By enforcing zero kerf loss (kerfMm: 0) and zero default squaring trims, it matches real diamond-scored glass cutting without blocking the HTTP event loop.",
        targetSelector: "#section-dev-architecture",
        focusArchNodeIndex: 2,
        suggestedReplies: [
          "How is the FOCIT LMS architected?",
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          "ScrapZero started with fabricators at Muytech Aluminium in Ipaja, Lagos. Generic cutting apps didn't match how glass is actually cut, so Opeyemi built a simple web tool with printable sheets for their workshop.",
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me about FOCITSA & teaching",
          "Tell me about RightAware.ng",
        ],
      },
    },
  },
  {
    id: "how-built",
    keywords: [
      "how is this built",
      "how was this built",
      "how does this work",
      "how did you build",
      "three.js",
      "threejs",
      "webgl",
      "3d website",
      "3d engine",
      "this site",
      "this website",
      "this portfolio",
    ],
    responses: {
      client: {
        dialogue:
          "This interactive portfolio adapts its layout and content depending on whether you're a business client, hiring team, developer, or casual visitor. It also includes an automatic lightweight fallback so it stays readable and accessible on older devices.",
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "How does ScrapZero work?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `Under the hood: a single imperative Three.js SceneEngine (zero React setState inside requestAnimationFrame), capped DPR <= 1.85, visibility-change rAF pausing, camera.setViewOffset compensation for the morphing rail/dock, and deterministic GPU disposal on world swap. The backend enforces a single Redis state owner via scripts/check-state-boundary.mjs, Hashcash PoW tickets, and versioned persona-partitioned caching (${PROFILE_CACHE_VERSION}).`,
        targetSelector: "#section-dev-architecture",
        focusArchNodeIndex: 0,
        suggestedReplies: [
          "Inspect the Redis state boundary",
          "Explain Piscina zero-kerf glass offload",
          "How is the FOCIT LMS architected?",
        ],
      },
      casual: {
        dialogue:
          "This site switches its layout depending on who visits. This view stays warm, simple, and free of tech jargon, while developers get a technical view with code details.",
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me Opeyemi's story",
          "Tell me about FOCITSA & teaching",
        ],
      },
    },
  },
  {
    id: "focit-ecosystem",
    keywords: [
      "focit",
      "focitsa",
      "uniosun",
      "lms",
      "moodle",
      "focitsa-kb",
      "knowledge base",
      "symposium",
      "portal",
      "neon",
      "postgres",
      "postgresql",
    ],
    responses: {
      client: {
        dialogue:
          `At Osun State University, Opeyemi is Academic Director II for FOCITSA (2026/2027) and maintains the focitsa.org faculty portal launched for the December 2026 Symposium. He is also building a student learning platform, an offline study library, and a QR Code Studio.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "How does ScrapZero work?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "The FOCIT Digital Ecosystem spans the focitsa.org frontend, FOCIT LMS (PostgreSQL on Neon, Upstash Redis, JWT authentication, and a Moodle BFF layer), the offline-first FOCITSA Knowledge Base (focitsa-kb), and the FOCITSA QR Code Studio web app.",
        targetSelector: "#section-dev-architecture",
        focusArchNodeIndex: 3,
        suggestedReplies: [
          "Inspect the Redis state boundary",
          "Explain WhatsApp Socratic RAG",
          "How is this Three.js 3D website built?",
        ],
      },
      casual: {
        dialogue:
          "As Academic Director II at FOCITSA (UNIOSUN), Opeyemi helped launch focitsa.org for the December 2026 Symposium. He also builds study tools for students, including an offline knowledge base and a QR Code Studio.",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me about peer STEM tutorials",
          "Tell me about the WhatsApp AI tutor",
        ],
      },
    },
  },
  {
    id: "rightaware",
    keywords: ["rightaware", "legal", "civic", "pidgin", "triage", "rights"],
    responses: {
      client: {
        dialogue:
          `RightAware (${projects.rightaware.liveUrl}) is a mobile-first legal awareness platform supporting English and Nigerian Pidgin, offline rights cards, emergency triage workflows, and a built-in plain-language AI assistant.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "How does ScrapZero work?",
          "What services does Opeyemi offer?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "RightAware.ng combines bilingual English and Nigerian Pidgin content, offline-capable rights cards, structured emergency triage flows, and an embedded AI legal assistant designed to remain accessible under constrained mobile networks.",
        targetSelector: "#section-dev-systems",
        focusArchNodeIndex: 4,
        suggestedReplies: [
          "Explain WhatsApp Socratic RAG",
          "How is this Three.js 3D website built?",
        ],
      },
      casual: {
        dialogue:
          "RightAware.ng helps people read their legal rights in English or Nigerian Pidgin. It includes offline cards, emergency steps, and a simple AI guide that works on low data.",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me about the WhatsApp AI tutor",
          "Tell me Opeyemi's story",
        ],
      },
    },
  },
  {
    id: "kacfirms",
    keywords: ["kolawole", "kac", "kacfirms", "accounting", "tax", "freelance"],
    responses: {
      client: {
        dialogue:
          `For Kolawole & Co. (${projects.kac.liveUrl}), Opeyemi built and launched a fast corporate website for an accounting and tax advisory firm with clean executive positioning and direct inquiry pathways.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "How does ScrapZero work?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `Kolawole & Co. (${projects.kac.liveUrl}) is a lightweight corporate static web platform deployed on Vercel Edge Network, demonstrating fast edge delivery for commercial clients.`,
        targetSelector: "#section-dev-systems",
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          `Kolawole & Co. (${projects.kac.liveUrl}) was Opeyemi's first paid freelance website, built for an accounting and tax firm.`,
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me Opeyemi's story",
          "Tell me about ScrapZero",
        ],
      },
    },
  },
  {
    id: "whatsapp-tutor",
    keywords: ["whatsapp", "tutor", "socratic", "rag", "quiz", "stem", "edtech"],
    responses: {
      client: {
        dialogue:
          "Opeyemi is building a WhatsApp study tutor and quiz helper that guides students step by step instead of giving raw answers. It shows how AI helpers can stay focused and useful for real teams.",
        targetSelector: "#section-client-services",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "The WhatsApp AI Socratic Tutor uses a Node.js backend, Retrieval-Augmented Generation (RAG) grounded in academic materials, and Redis session state to run interactive quizzes and enforce Socratic prompting guardrails rather than leaking direct answers.",
        targetSelector: "#section-dev-architecture",
        focusArchNodeIndex: 4,
        suggestedReplies: [
          "Inspect the Redis state boundary",
          "How is this Three.js 3D website built?",
        ],
      },
      casual: {
        dialogue:
          "Instead of handing out lazy homework answers, Opeyemi's WhatsApp study tutor asks helpful step-by-step questions and practice quizzes so students actually understand the topic!",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me about FOCITSA & teaching",
          "Tell me Opeyemi's story",
        ],
      },
    },
  },
  {
    id: "state-boundary",
    keywords: [
      "redis",
      "boundary",
      "invariant",
      "check-state-boundary",
      "ast",
      "mutex",
      "lock",
      "cache",
      "pow",
      "qstash",
    ],
    responses: {
      client: {
        dialogue:
          "Every backend project uses built-in security checks, traffic limits, and smart caching so your site stays fast, reliable, and safe from unexpected traffic or AI cost spikes.",
        targetSelector: "#section-client-services",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `All Upstash Redis operations live behind one authoritative module (apps/backend/src/conversation-state/state-store.js). scripts/check-state-boundary.mjs enforces this boundary, AsyncLocalStorage provides re-entrant mutex locks paired with token-verified Redis locks, and PA cache keys are versioned and partitioned by persona (${PROFILE_CACHE_VERSION}:<persona>:<key>).`,
        targetSelector: "#section-dev-architecture",
        focusArchNodeIndex: 1,
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Explain Piscina zero-kerf glass offload",
        ],
      },
      casual: {
        dialogue:
          "Think of it like tidy house rules for software. Automated checks keep everything running safely even when lots of people visit at once.",
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me Opeyemi's story",
        ],
      },
    },
  },
  {
    id: "about-leadership",
    keywords: [
      "who is opeyemi",
      "about opeyemi",
      "opeyemi's story",
      "tell me about opeyemi",
      "who are you",
      "story",
      "academic director",
      "tutorial",
      "tutorials",
      "teaching",
      "leadership",
      "community",
      "betechified",
      "esi",
      "siwes",
      "cih",
      "machine learning",
    ],
    responses: {
      client: {
        dialogue:
          `${identity.fullName} (${identity.initials}) is a Full-Stack Software Engineer and 300-level Computer Science student (Academic Director II at FOCITSA, UNIOSUN). After completing the BeTechified backend bootcamp and two internships at Community Innovation Hub in Lagos (ESI 2025 and SIWES I 2026), he builds business websites, portals, and custom tools including ScrapZero, RightAware.ng, kacfirms.com, and focitsa.org.`,
        targetSelector: "#section-client-hiring",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "How does ScrapZero work?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `${identity.fullName} (${identity.initials} / @${identity.handle}) is a 300-level CS undergraduate & Academic Director II at FOCITSA (UNIOSUN) pursuing AI/ML engineering. BeTechified backend bootcamp graduate with two internships at CIH Lagos (ESI 2025 & SIWES I 2026).`,
        targetSelector: "#section-dev-systems",
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          `Opeyemi (${identity.fullName}) is a 300-level Computer Science student at Osun State University and Academic Director II for FOCITSA (2026/2027), heading toward AI & Machine Learning. He leads peer STEM tutorials (Math, Physics, Chemistry, Java, Python) and curates vetted tech scholarships and internships for students!`,
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me about ScrapZero",
          "Tell me about RightAware.ng",
        ],
      },
    },
  },
  {
    id: "stack-skills",
    keywords: [
      "stack",
      "tech stack",
      "skills",
      "languages",
      "tools",
      "react",
      "typescript",
      "node",
      "python",
      "java",
    ],
    responses: {
      client: {
        dialogue:
          "Opeyemi uses reliable modern web tools covering mobile-friendly design, secure servers, databases, and fast hosting. Check the Hiring Brief or switch to Developer view for the full list.",
        targetSelector: "#section-client-hiring",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "Start a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "Core production stack: TypeScript, JavaScript, Node.js, Express.js, React, Vite, Three.js/WebGL2, Piscina Worker Threads, PostgreSQL (Neon), MongoDB Atlas, Upstash Redis, Zod, Vercel & Render. Familiar: Python, Java, RAG pipelines, Upstash QStash.",
        targetSelector: "#section-dev-benchmarks",
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          "He mixes modern web tools, mobile-friendly design, and helpful AI workflows to turn real problems into simple, everyday apps!",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me Opeyemi's story",
        ],
      },
    },
  },
  {
    id: "contact-hire",
    keywords: ["contact", "book", "email", "message", "hello", "hi", "github", "reach out"],
    responses: {
      client: {
        dialogue:
          `I've scrolled you to the contact form. Pick "Client Project" or "Hiring / Role", or email ${identity.email} directly.`,
        targetSelector: "#section-client-contact",
        suggestedReplies: [
          "What services does Opeyemi offer?",
          "How does ScrapZero work?",
        ],
      },
      developer: {
        dialogue:
          `Review Opeyemi's code on GitHub (@${identity.handle}), send a technical note below, or email ${identity.email} directly.`,
        targetSelector: "#section-dev-contact",
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          `Opeyemi loves hearing from students, fellow builders, and curious visitors! Drop a quick note below or reach out on X, Instagram, LinkedIn, or ${identity.email}.`,
        targetSelector: "#section-casual-connect",
        suggestedReplies: [
          "Tell me Opeyemi's story",
          "Tell me about FOCITSA & teaching",
        ],
      },
    },
  },
];

export function resolveLocalKnowledge(query: string, persona: ClientPersona): LocalPAResolution {
  const normalized = query.toLowerCase().trim();

  for (const topic of TOPICS) {
    if (topic.keywords.some((kw) => matchesKeyword(normalized, kw))) {
      const reply = topic.responses[persona];
      return {
        matched: true,
        dialogue: reply.dialogue,
        targetSelector: reply.targetSelector,
        focusArchNodeIndex: reply.focusArchNodeIndex,
        suggestedReplies: reply.suggestedReplies,
      };
    }
  }

  const fallbacks: Record<ClientPersona, LocalPAResolution> = {
    client: {
      matched: false,
      dialogue:
        "I can help you explore services (websites, e-commerce, portals, custom tools), live case studies like ScrapZero and RightAware.ng, or Opeyemi's Hiring Brief. What would you like to check first?",
      targetSelector: "#section-client-services",
      suggestedReplies: [
        "What services does Opeyemi offer?",
        "How does ScrapZero work?",
        "Tell me about Opeyemi's experience",
      ],
    },
    developer: {
      matched: false,
      dialogue:
        "Ask me about this site's imperative Three.js SceneEngine, ScrapZero's Piscina worker offload, FOCIT LMS (PostgreSQL/Neon + Moodle BFF), or the Redis state boundary.",
      targetSelector: "#section-dev-architecture",
      suggestedReplies: [
        "How is this Three.js 3D website built?",
        "Explain Piscina zero-kerf glass offload",
        "Inspect the Redis state boundary",
      ],
    },
    casual: {
      matched: false,
      dialogue:
        "Ask me anything about Opeyemi: teaching at UNIOSUN, ScrapZero in Lagos, RightAware.ng, or how to say hello.",
      targetSelector: "#section-casual-story",
      suggestedReplies: [
        "Tell me Opeyemi's story",
        "Tell me about FOCITSA & teaching",
      ],
    },
  };

  return fallbacks[persona];
}
