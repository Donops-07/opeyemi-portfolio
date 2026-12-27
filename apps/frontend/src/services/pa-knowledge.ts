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

const TOPICS: readonly TopicEntry[] = [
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
      "built",
    ],
    responses: {
      client: {
        dialogue:
          "This 3D experience was custom-engineered from scratch in Three.js and React so decision-makers immediately see live product proof instead of wading through developer jargon. Every theme swaps its entire 3D environment cleanly with automatic mobile & 2D fallback resilience, backed by a zero-trust Express + Redis API.",
        targetSelector: "#section-client-engagements",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "How does ScrapZero work?",
          "Book a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `Under the hood: a single imperative Three.js SceneEngine (zero React setState inside requestAnimationFrame), capped DPR <= 2, visibility-change rAF pausing, camera.setViewOffset compensation for the morphing rail/dock, and deterministic GPU disposal on world swap. The backend enforces a single Redis state owner via scripts/check-state-boundary.mjs, Hashcash PoW Web Worker tickets, and versioned persona-partitioned caching (${PROFILE_CACHE_VERSION}).`,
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
          "Glad you asked! This whole site is a real 3D playground powered by Three.js. When you picked Casual Visitor, I swapped the dark metal chambers for this sunlit ceramic studio and changed my own shell into warm pearl & terracotta—plus I glide around the page watching what you're exploring so I can jump in if you need me!",
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me Opeyemi's story",
          "Tell me about FOCITSA & teaching",
          "Say hi or ask about tutorials",
        ],
      },
    },
  },
  {
    id: "scrapzero",
    keywords: ["scrapzero", "muytech", "aluminium", "aluminum", "glass", "guillotine", "kerf", "squaring", "trim", "pdfmake", "piscina", "cutting"],
    responses: {
      client: {
        dialogue:
          `ScrapZero (${projects.scrapzero.liveUrl}) is Opeyemi's 2D guillotine glass-cutting optimizer built for Muytech Aluminium System Enterprises in Ipaja, Lagos. Unlike generic cutters, it models diamond score-and-snap glass cutting with zero kerf loss and no default squaring trims—generating exact layouts and printable pdfmake cut-sheets.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "How was this 3D website built?",
          "Book a project inquiry",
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
          "ScrapZero started when Opeyemi worked alongside fabricators at Muytech Aluminium System Enterprises in Ipaja, Lagos. Generic cutting apps assumed saw-blade waste and forced trims—but glass cutters score with a diamond and snap cleanly with zero kerf loss! So Opeyemi built a fast web tool and printable cut-sheets around their exact craft.",
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me about FOCITSA & teaching",
          "Tell me about RightAware.ng",
          "Say hi or ask about tutorials",
        ],
      },
    },
  },
  {
    id: "focit-ecosystem",
    keywords: ["focit", "focitsa", "uniosun", "lms", "moodle", "focitsa-kb", "knowledge base", "qr", "symposium", "portal", "neon", "postgres", "postgresql"],
    responses: {
      client: {
        dialogue:
          `At Osun State University, Opeyemi serves as Academic Director II for FOCITSA (2026/2027) and maintains the focitsa.org faculty frontend—launched alongside the December 2026 Leadership & Academic Symposium—while building the FOCIT LMS, offline-first Knowledge Base (focitsa-kb), and FOCITSA QR Code Studio.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "How does ScrapZero work?",
          "Book a project inquiry",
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
          "As Academic Director II at FOCITSA (UNIOSUN), Opeyemi helped launch focitsa.org during the December 2026 Leadership & Academic Symposium, and builds digital tools for computing students—including the FOCIT LMS, an offline-first study knowledge base (focitsa-kb), and a QR Code Studio!",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me about peer STEM tutorials",
          "Tell me about the WhatsApp AI tutor",
          "Say hi or ask about tutorials",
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
          `RightAware (${projects.rightaware.liveUrl}) is a civic-tech and legal awareness web platform supporting English and Nigerian Pidgin, offline rights cards, emergency triage workflows, and an embedded AI legal assistant.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "How does ScrapZero work?",
          "What engagement models does Ope offer?",
          "Book a project inquiry",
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
          "View Opeyemi's full stack",
        ],
      },
      casual: {
        dialogue:
          "RightAware.ng is a civic-tech platform Opeyemi is building so everyday Nigerians can read their legal rights in clear English or Nigerian Pidgin—complete with offline rights cards, emergency triage, and a built-in AI legal assistant!",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me about the WhatsApp AI tutor",
          "Tell me Opeyemi's story",
          "Say hi or ask about tutorials",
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
          `For Kolawole & Co. (${projects.kac.liveUrl}), Opeyemi built and deployed a crisp corporate static website on Vercel for an accounting and tax advisory firm—delivering fast load times and clear client conversion.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "How does ScrapZero work?",
          "Book a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `Kolawole & Co. (${projects.kac.liveUrl}) is a lightweight corporate static web package deployed on Vercel Edge Network, demonstrating fast Jamstack delivery for commercial clients.`,
        targetSelector: "#section-dev-systems",
        suggestedReplies: [
          "View Opeyemi's full stack",
          "How is this Three.js 3D website built?",
        ],
      },
      casual: {
        dialogue:
          `Kolawole & Co. (${projects.kac.liveUrl}) was Opeyemi's first paid freelance web project—building and launching a clean corporate website on Vercel for an accounting and tax firm!`,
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
    keywords: ["whatsapp", "tutor", "socratic", "rag", "quiz", "students", "stem", "edtech"],
    responses: {
      client: {
        dialogue:
          "Opeyemi is building a WhatsApp-based Socratic AI academic tutor and quiz bot using Node.js, RAG, and Redis—demonstrating practical conversational AI workflows with strict guardrails and session state management.",
        targetSelector: "#section-client-engagements",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "How was this 3D website built?",
          "Book a project inquiry",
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
          "View Opeyemi's full stack",
        ],
      },
      casual: {
        dialogue:
          "Instead of building another AI bot that just hands out homework answers, Opeyemi is building a WhatsApp study tutor and quiz bot that asks guiding Socratic questions so STEM students actually master the concepts!",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "Tell me about FOCITSA & teaching",
          "Tell me Opeyemi's story",
          "Say hi or ask about tutorials",
        ],
      },
    },
  },
  {
    id: "state-boundary",
    keywords: ["redis", "boundary", "invariant", "check-state-boundary", "ast", "mutex", "lock", "cache", "zero-trust", "pow", "qstash"],
    responses: {
      client: {
        dialogue:
          "Opeyemi uses automated architectural guardrails and strict API cost caps (rate limits, session verification, and caching) so your production platform stays secure, fast, and immune to surprise cloud or AI bill spikes.",
        targetSelector: "#section-client-engagements",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "Book a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `All Upstash Redis operations live behind one authoritative module (apps/backend/src/conversation-state/state-store.js). A static gate (scripts/check-state-boundary.mjs) blocks any unauthorized client imports before commit, AsyncLocalStorage provides re-entrant mutex locks, and PA cache keys are versioned and partitioned by persona (cache:query:${PROFILE_CACHE_VERSION}:<persona>:<key>).`,
        targetSelector: "#section-dev-architecture",
        focusArchNodeIndex: 1,
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Explain Piscina zero-kerf glass offload",
          "View Opeyemi's full stack",
        ],
      },
      casual: {
        dialogue:
          "Think of it like good house rules for code! Opeyemi builds automatic safety checks into his projects so everything stays fast, tidy, and reliable—even when lots of people visit at the same time.",
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "How does this 3D website work?",
          "Tell me Opeyemi's story",
        ],
      },
    },
  },
  {
    id: "about-leadership",
    keywords: [
      "who",
      "about",
      "opeyemi",
      "ope",
      "ooa",
      "donops",
      "story",
      "academic",
      "director",
      "teach",
      "tutorial",
      "tutorials",
      "leadership",
      "community",
      "betechified",
      "siwes",
      "cih",
      "ai/ml",
      "ai",
      "ml",
      "machine learning",
    ],
    responses: {
      client: {
        dialogue:
          `${identity.fullName} (${identity.initials} / @${identity.handle}) is a Full-Stack & Backend Systems Engineer (AI/ML focus), 300-level CS student & Academic Director II at FOCITSA (UNIOSUN), BeTechified backend bootcamp graduate, and SIWES I alum from Community Innovation Hub (CIH) Lagos—shipping ScrapZero, RightAware.ng, kacfirms.com, and focitsa.org.`,
        targetSelector: "#section-client-cases",
        suggestedReplies: [
          "How does ScrapZero work?",
          "What engagement models does Ope offer?",
          "Book a project inquiry",
        ],
      },
      developer: {
        dialogue:
          `${identity.fullName} (${identity.initials} / @${identity.handle}) is a 300-level CS undergraduate & Academic Director II at FOCITSA (UNIOSUN) pursuing long-term AI/ML engineering from first principles. A BeTechified backend bootcamp graduate and SIWES I alum at CIH Lagos, he builds Node.js/Express, PostgreSQL (Neon), MongoDB, Redis, RAG, and Three.js systems.`,
        targetSelector: "#section-dev-systems",
        suggestedReplies: [
          "View Opeyemi's full stack",
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          `Opeyemi (${identity.fullName}, or ${identity.initials}) is a 300-level Computer Science student at Osun State University and Academic Director II for FOCITSA (2026/2027), aiming long-term toward AI & Machine Learning. He graduated from BeTechified's backend bootcamp, did his SIWES I at CIH Lagos, leads peer STEM tutorials (Math, Physics, Chemistry, Java, Python), and runs a vetted tech scholarships & internships community!`,
        targetSelector: "#section-casual-story",
        suggestedReplies: [
          "Tell me about ScrapZero",
          "How does this 3D website work?",
          "Say hi or ask about tutorials",
        ],
      },
    },
  },
  {
    id: "stack-skills",
    keywords: ["stack", "tech", "skills", "languages", "tools", "react", "typescript", "node", "python", "java", "cloudinary", "vercel", "render"],
    responses: {
      client: {
        dialogue:
          "Opeyemi builds end-to-end with modern production tools—React, TypeScript, and Three.js on the frontend, paired with Node.js, Express, PostgreSQL (Neon), MongoDB Atlas, Upstash Redis, Cloudinary, Vercel, and Render.",
        targetSelector: "#section-client-engagements",
        suggestedReplies: [
          "What engagement models does Ope offer?",
          "Book a project inquiry",
        ],
      },
      developer: {
        dialogue:
          "Core stack: TypeScript, JavaScript, Python, Java; React, Vite, Three.js/WebGL2, HTML5 Canvas; Node.js, Express.js, Piscina Worker Threads, Zod, JWT, pdfmake; PostgreSQL (Neon), MongoDB Atlas, Upstash Redis & QStash, Cloudinary, Vercel, and Render.",
        targetSelector: "#section-dev-benchmarks",
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
          "Connect with Opeyemi on GitHub",
        ],
      },
      casual: {
        dialogue:
          "His toolkit blends TypeScript, Python, Java, React, and Three.js for 3D experiences like this one with Node.js, Express, PostgreSQL (Neon), MongoDB, and Redis on the backend!",
        targetSelector: "#section-casual-community",
        suggestedReplies: [
          "How does this 3D website work?",
          "Say hi or ask about tutorials",
        ],
      },
    },
  },
  {
    id: "contact-hire",
    keywords: ["contact", "hire", "book", "email", "contract", "pricing", "engagement", "sprint", "available", "hello", "hi", "github", "models", "offer"],
    responses: {
      client: {
        dialogue:
          `Opeyemi is available for corporate/Jamstack web packages, interactive 3D experiences, custom operational tools like ScrapZero, and backend/AI architecture sprints. I've scrolled you to the inquiry form—or reach him directly at ${identity.email}.`,
        targetSelector: "#section-client-contact",
        suggestedReplies: [
          "How does ScrapZero work?",
          "How was this 3D website built?",
        ],
      },
      developer: {
        dialogue:
          `You can review Opeyemi's code on GitHub (@${identity.handle}), drop a technical note below, or email ${identity.email} directly for backend/AI architecture reviews, collaborations, or engineering roles.`,
        targetSelector: "#section-dev-contact",
        suggestedReplies: [
          "How is this Three.js 3D website built?",
          "Inspect the Redis state boundary",
        ],
      },
      casual: {
        dialogue:
          `Opeyemi loves hearing from curious visitors, fellow students, and builders! Drop a note below about peer STEM tutorials, tech communities, or collaborations—or connect via LinkedIn, X, Instagram, or ${identity.email}.`,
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
    if (topic.keywords.some((kw) => normalized.includes(kw))) {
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

  // Soft persona-matched fallback if backend is unreachable
  const fallbacks: Record<ClientPersona, LocalPAResolution> = {
    client: {
      matched: false,
      dialogue:
        "I can walk you through ScrapZero's zero-kerf 2D glass optimizer, live web platforms (RightAware.ng, kacfirms.com, focitsa.org), how this 3D site was built, or direct sprint options. Which would you like to explore?",
      targetSelector: "#section-client-cases",
      suggestedReplies: [
        "How does ScrapZero work?",
        "How was this 3D website built?",
        "Book a project inquiry",
      ],
    },
    developer: {
      matched: false,
      dialogue:
        "Ask me about this site's imperative Three.js SceneEngine, ScrapZero's Piscina zero-kerf 2D guillotine workers, FOCIT LMS (PostgreSQL/Neon + Moodle BFF), or the Redis state boundary invariant.",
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
        "I'm happy to share anything about Opeyemi—his path toward AI & ML, serving as Academic Director II at FOCITSA (UNIOSUN), building ScrapZero in Lagos, or how this 3D space works!",
      targetSelector: "#section-casual-story",
      suggestedReplies: [
        "Tell me Opeyemi's story",
        "How does this 3D website work?",
        "Say hi or ask about tutorials",
      ],
    },
  };

  return fallbacks[persona];
}
