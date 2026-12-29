import { OWNER_PROFILE, PROFILE_CACHE_VERSION } from "@portfolio/shared";

export interface ClientMetric {
  id: string;
  value: string;
  label: string;
  detail: string;
}

export interface ClientCaseStudy {
  id: string;
  client: string;
  title: string;
  impactBadge: string;
  businessProblem: string;
  deliveredOutcome: string;
  roiHighlight: string;
  liveUrl?: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
}

export interface ClientCapability {
  id: string;
  tag: string;
  title: string;
  timeline: string;
  description: string;
  deliverables: readonly string[];
  proofLabel?: string;
  proofUrl?: string;
}

export interface ClientProcessStep {
  id: string;
  step: string;
  title: string;
  detail: string;
}

export interface RecruiterBriefData {
  targetRole: string;
  location: string;
  education: string;
  academicRole: string;
  resumePdfPath: string;
  highlights: readonly { id: string; org: string; summary: string }[];
  stackGroups: readonly { id: string; label: string; items: readonly string[] }[];
}

export interface DevArchNode {
  id: string;
  nodeIndex: number;
  title: string;
  subsystem: string;
  summary: string;
  invariant: string;
  stackTags: readonly string[];
  codeSnippet: string;
}

export interface DevSystemTradeoff {
  id: string;
  decision: string;
  rationale: string;
}

export interface DevSystemDeepDive {
  repoVisibility: "Private Client Repo" | "Public Repo";
  codeSnippetTitle: string;
  codeSnippet: string;
  folderOrBoundaryNote: string;
}

export interface DevSystemSpec {
  id: string;
  slug: string;
  name: string;
  domain: string;
  constraint: string;
  architectureFlow: readonly string[];
  solution: string;
  tradeoffs: readonly DevSystemTradeoff[];
  benchmark: string;
  /** Optional placeholder slot: add real measured metrics (e.g. p95 latency, cache hit rate) once benchmarked */
  measuredBenchmarks?: readonly string[];
  repoOrLiveUrl: string;
  repoOrLiveLabel: string;
  tags: readonly string[];
  deepDive?: DevSystemDeepDive;
}

export interface DevStackGroup {
  id: string;
  tier: "core" | "familiar";
  tierLabel: string;
  category: string;
  items: readonly { id: string; name: string; detail: string }[];
}

export interface CasualStoryChapter {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  image: string;
  imageAlt: string;
  caption: string;
  story: string;
}

export interface CasualHighlight {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  linkUrl?: string;
  linkLabel?: string;
}

export const PROFILE_META = OWNER_PROFILE.identity;

/* ===========================
   CLIENT VIEW EXCLUSIVE DATA
   =========================== */
export const CLIENT_METRICS: readonly ClientMetric[] = [
  {
    id: "metric-live-systems",
    value: "4+",
    label: "Live Production Platforms",
    detail: "ScrapZero, RightAware.ng, FOCITSA Portal, and Kolawole & Co.",
  },
  {
    id: "metric-sprint-window",
    value: "2–6 wks",
    label: "Focused Sprint Delivery",
    detail: "End-to-end scoping, responsive design, and live deployment",
  },
  {
    id: "metric-exact-fit",
    value: "Exact Fit",
    label: "Built Around Your Workflow",
    detail: "Custom operational tools modeled on how your team actually works",
  },
  {
    id: "metric-response",
    value: "< 24 hrs",
    label: "Direct Project Response",
    detail: "Clear communication, realistic timelines, and clean handoff",
  },
] as const;

export const CLIENT_CASE_STUDIES: readonly ClientCaseStudy[] = [
  {
    id: "case-scrapzero",
    client: OWNER_PROFILE.projects.scrapzero.clientOrOrg,
    title: "ScrapZero: Glass-Cutting Layout Tool",
    impactBadge: "LIVE WORKSHOP TOOL",
    businessProblem:
      "Glass and aluminium fabricators were planning sheet cuts by hand, which took time and caused avoidable glass waste.",
    deliveredOutcome:
      "Built a fast web app that calculates glass layouts in seconds and exports printable sheets for the workshop floor.",
    roiHighlight: "Exact sheet sizes with printable workshop cut-sheets.",
    liveUrl: OWNER_PROFILE.projects.scrapzero.liveUrl,
    secondaryUrl: OWNER_PROFILE.projects.scrapzero.secondaryUrl,
    secondaryLabel: "Muytech Portal",
  },
  {
    id: "case-rightaware",
    client: OWNER_PROFILE.projects.rightaware.clientOrOrg,
    title: "RightAware.ng: Civic & Legal Help Platform",
    impactBadge: "EN & PIDGIN · WORKS OFFLINE",
    businessProblem:
      "Everyday people needed simple, phone-friendly legal rights info in both English and Nigerian Pidgin, even without internet.",
    deliveredOutcome:
      "Building a bilingual platform with offline rights cards, emergency steps, and a plain-language AI helper.",
    roiHighlight: "Works on low data and urgent mobile situations.",
    liveUrl: OWNER_PROFILE.projects.rightaware.liveUrl,
  },
  {
    id: "case-kac",
    client: OWNER_PROFILE.projects.kac.clientOrOrg,
    title: "Kolawole & Co.: Accounting & Tax Website",
    impactBadge: "COMPANY WEBSITE",
    businessProblem:
      "An accounting and tax firm needed a fast, professional website so new business clients could find them and reach out.",
    deliveredOutcome:
      "Built and launched a clean website with clear service pages and simple contact options.",
    roiHighlight: "Fast-loading website built for client inquiries.",
    liveUrl: OWNER_PROFILE.projects.kac.liveUrl,
  },
  {
    id: "case-focit",
    client: OWNER_PROFILE.projects.focitEcosystem.clientOrOrg,
    title: "FOCIT Digital Ecosystem: Portal & Study Tools",
    impactBadge: "SCHOOL PLATFORM",
    businessProblem:
      "Students and staff at UNIOSUN's computing faculty needed one place for updates, learning, and offline study notes.",
    deliveredOutcome:
      "Maintain the live focitsa.org portal and build a student learning app, an offline study library, and a QR Code Studio.",
    roiHighlight: "Launched focitsa.org for the December 2026 Symposium.",
    liveUrl: OWNER_PROFILE.projects.focitEcosystem.liveUrl,
    secondaryUrl: OWNER_PROFILE.projects.focitEcosystem.secondaryUrl,
    secondaryLabel: "FOCIT Repo",
  },
] as const;

export const CLIENT_CAPABILITIES: readonly ClientCapability[] = [
  {
    id: "cap-corporate-web",
    tag: "WEBSITES",
    title: "Business & Corporate Websites",
    timeline: "2 – 3 Weeks",
    description:
      "Fast, clean company websites that clearly explain what you do and make it easy for customers to reach you.",
    deliverables: [
      "Mobile-friendly design built for your brand",
      "Simple contact forms, WhatsApp/email links, and Google-ready setup",
      "Fast, reliable hosting",
    ],
    proofLabel: "Live Proof: Kolawole & Co. ↗",
    proofUrl: OWNER_PROFILE.projects.kac.liveUrl,
  },
  {
    id: "cap-ecommerce",
    tag: "ONLINE SALES",
    title: "E-Commerce & Booking Platforms",
    timeline: "3 – 5 Weeks",
    description:
      "Online stores, product catalogs, booking pages, and order dashboards that work smoothly on phones.",
    deliverables: [
      "Product or service listings with search, filters, and a cart",
      "Online payments and order confirmation alerts",
      "Easy admin page to update stock, prices, and orders",
    ],
  },
  {
    id: "cap-portals",
    tag: "SCHOOLS & ORGS",
    title: "School, Faculty & Organization Portals",
    timeline: "3 – 6 Weeks",
    description:
      "Simple web portals for schools, faculties, and groups. Keep updates, member logins, and study files in one place.",
    deliverables: [
      "Separate logins for admins, staff, and students",
      "File libraries that stay fast on slow connections",
      "Event schedules and handy group tools in one site",
    ],
    proofLabel: "Live Proof: FOCITSA Portal ↗",
    proofUrl: OWNER_PROFILE.projects.focitEcosystem.liveUrl,
  },
  {
    id: "cap-custom-tools",
    tag: "CUSTOM TOOLS",
    title: "Custom Business Tools & AI Assistants",
    timeline: "3 – 6 Weeks",
    description:
      "Turn messy spreadsheets and slow manual math into simple web apps, printable reports, and helpful AI assistants.",
    deliverables: [
      "Built around how your team actually works",
      "Printable PDF reports, cut-sheets, or summaries",
      "AI helpers that only answer from your approved documents",
    ],
    proofLabel: "Live Proof: ScrapZero ↗",
    proofUrl: OWNER_PROFILE.projects.scrapzero.liveUrl,
  },
] as const;

export const CLIENT_PROCESS_STEPS: readonly ClientProcessStep[] = [
  {
    id: "proc-1",
    step: "01",
    title: "Plan & Timeline",
    detail: "We agree on the pages, features, budget, and delivery date up front.",
  },
  {
    id: "proc-2",
    step: "02",
    title: "Weekly Previews",
    detail: "You get a live link every week so we can fix things early.",
  },
  {
    id: "proc-3",
    step: "03",
    title: "Launch & Handoff",
    detail: "Tested on phone and desktop, launched live, with a clear guide for your team.",
  },
] as const;

export const RECRUITER_BRIEF: RecruiterBriefData = {
  targetRole: OWNER_PROFILE.identity.role,
  location: OWNER_PROFILE.identity.location,
  education: OWNER_PROFILE.identity.education,
  academicRole: OWNER_PROFILE.identity.academicRole,
  resumePdfPath: "/Ogunshina-Opeyemi-Resume.pdf",
  highlights: [
    {
      id: "exp-muytech",
      org: "Muytech Aluminium (Production Tool)",
      summary: OWNER_PROFILE.experience.muytech,
    },
    {
      id: "exp-siwes",
      org: "Community Innovation Hub (ESI 2025 & SIWES I 2026)",
      summary: OWNER_PROFILE.experience.siwes,
    },
    {
      id: "exp-betechified",
      org: "BeTechified Backend Bootcamp",
      summary: OWNER_PROFILE.experience.betechified,
    },
    {
      id: "exp-focitsa",
      org: "FOCITSA · Osun State University",
      summary: OWNER_PROFILE.experience.focitsa,
    },
  ],
  stackGroups: [
    {
      id: "rb-frontend",
      label: "Frontend",
      items: ["TypeScript", "JavaScript", ...OWNER_PROFILE.stack.frontend],
    },
    {
      id: "rb-backend",
      label: "Backend & Systems",
      items: [...OWNER_PROFILE.stack.backend, "Python", "Java"],
    },
    {
      id: "rb-data",
      label: "Data & Deploy",
      items: [...OWNER_PROFILE.stack.dataAndCloud],
    },
  ],
} as const;

/* ===========================
   DEVELOPER VIEW EXCLUSIVE DATA
   =========================== */
export const DEV_ARCH_NODES: readonly DevArchNode[] = [
  {
    id: "arch-three-engine",
    nodeIndex: 0,
    title: "Imperative Three.js SceneEngine",
    subsystem: "apps/frontend/src/three/",
    summary:
      "Decouples the 60fps WebGL render loop entirely from React reconciliation. Single WebGLRenderer owner, capped DPR (<=2), visibility pause, dynamic camera.setViewOffset for docked nav bars, and deterministic GPU disposal on every world swap.",
    invariant:
      "Zero React setState calls inside requestAnimationFrame; every world dispose() frees geometries, materials, and textures.",
    stackTags: ["Three.js", "WebGL2", "Custom Shaders", "Raycaster", "Zero-Leak Disposal"],
    codeSnippet: `// Single WebGLRenderer + deterministic GPU cleanup on world switch
this.activeWorld?.dispose();
this.activeWorld = createWorld(nextTheme);
this.activeWorld.mount(this.worldRoot);
this.cameraRig.setSafeInset(leftRailPx, bottomDockPx);`,
  },
  {
    id: "arch-state-boundary",
    nodeIndex: 1,
    title: "Zero-Trust Distributed State Boundary",
    subsystem: "apps/backend/src/conversation-state/state-store.js",
    summary:
      "All Upstash Redis operations (rate limits, 24h IP quotas, session mutexes, and versioned persona-scoped query cache) are strictly encapsulated inside one authoritative state-store module enforced by scripts/check-state-boundary.mjs.",
    invariant: "Any direct Redis/state-client import outside state-store.js fails CI with exit code 1.",
    stackTags: ["Node.js", "Express", "Upstash Redis", "AsyncLocalStorage", "Static Guardrail"],
    codeSnippet: `// Versioned persona-scoped cache key (${PROFILE_CACHE_VERSION}) in pa.router.ts
const scopedCacheKey = canonicalKey ? \`\${PROFILE_CACHE_VERSION}:\${persona}:\${canonicalKey}\` : "";
await lockContextStorage.run(sessionId, async () => {
  const release = await acquireSessionLock(sessionId);
  try { /* bounded Gemini call + atomic quota update */ } finally { await release(); }
});`,
  },
  {
    id: "arch-piscina-csp",
    nodeIndex: 2,
    title: "Off-Thread Piscina 2D Guillotine Engine",
    subsystem: "ScrapZero Industrial Engine",
    summary:
      "Offloads 2D guillotine glass-cutting nesting off the Node.js event loop into Piscina worker threads, paired with Upstash Redis caching and pdfmake cut-sheet generation. Models diamond score-and-snap glass cutting with zero kerf loss and no default squaring trims.",
    invariant: "kerfMm === 0 and squaringTrimMm === 0 by default; exact fabricator dimensions preserved.",
    stackTags: ["Piscina", "Worker Threads", "2D Guillotine", "Upstash Redis", "pdfmake"],
    codeSnippet: `// Offload CPU-bound 2D guillotine glass nesting without blocking HTTP I/O
const layout = await piscinaPool.run({
  stockSheet,
  pieces,
  kerfMm: 0,         // Diamond score-and-snap glass: zero kerf loss
  squaringTrimMm: 0, // Respect exact fabricator dimensions
});`,
  },
  {
    id: "arch-focit-ecosystem",
    nodeIndex: 3,
    title: "FOCIT LMS & Institutional Ecosystem",
    subsystem: "FOCITSA · Osun State University",
    summary:
      "Full-stack academic infrastructure combining the focitsa.org faculty frontend, FOCIT LMS (PostgreSQL on Neon, Redis, JWT auth, and a Moodle BFF layer), offline-first focitsa-kb study base, and FOCITSA QR Code Studio.",
    invariant: "Strict BFF token boundary between JWT client sessions and upstream Moodle APIs.",
    stackTags: ["PostgreSQL (Neon)", "Upstash Redis", "JWT", "Moodle BFF"],
    codeSnippet: `// Moodle BFF boundary: validate JWT session + serve Redis-cached course manifest
const user = verifyJwtSession(req.headers.authorization);
const courses = await getCachedOrFetchCourses(user.matricId, moodleBffClient);`,
  },
  {
    id: "arch-socratic-rag",
    nodeIndex: 4,
    title: "Socratic RAG Pipeline & PoW AI Gateway",
    subsystem: "WhatsApp AI Tutor + RightAware + Don Ops PA",
    summary:
      "Pairs Node.js + RAG + Redis Socratic tutoring and RightAware's embedded AI legal assistant with off-main-thread SHA-256 Hashcash PoW tickets, Zod schema contracts, and manifest anchor sanitization.",
    invariant: "Hallucinated selectors are stripped against site-manifest.json; API failures cleanly degrade to L1 heuristics.",
    stackTags: ["Node.js RAG", "Upstash Redis", "Zod Contracts", "Web Worker PoW", "Gemini API"],
    codeSnippet: `// Zero-token local telemetry + L1 heuristic before L2 LLM gateway
const l1 = resolveLocalPA(query, persona);
if (l1.confident) return l1;
return postWithAbortTimeout("/api/v1/pa/interaction", { query, persona }, 4500);`,
  },
] as const;

export const DEV_SYSTEM_SPECS: readonly DevSystemSpec[] = [
  {
    id: "sys-scrapzero",
    slug: "scrapzero",
    name: "ScrapZero: 2D Guillotine Glass Cut Optimizer",
    domain: "Industrial Compute · Production",
    constraint:
      "CPU-intensive 2D guillotine bin-packing blocks Node.js's single-threaded HTTP event loop under concurrent requests, while generic wood/metal optimizers force saw-kerf and squaring trim offsets that break diamond score-and-snap glass cutting.",
    architectureFlow: [
      "React Client",
      "Express API",
      "Upstash Redis Cache",
      "Piscina Worker Pool",
      "pdfmake Cut-Sheet",
    ],
    solution:
      "Offloaded 2D guillotine nesting to an isolated Piscina worker thread pool, cached layout results in Upstash Redis, and generated printable shop-floor cut-sheets via pdfmake with zero kerf loss and zero default squaring trims.",
    tradeoffs: [
      {
        id: "sz-tr-1",
        decision: "Piscina worker threads over a separate Python/Go microservice",
        rationale:
          "Kept deployment single-service and shared TypeScript/Node domain contracts while isolating CPU-bound nesting off the HTTP event loop.",
      },
      {
        id: "sz-tr-2",
        decision: "Zero kerf & zero default squaring trim by domain invariant",
        rationale:
          "Diamond score-and-snap glass cutting removes no blade width; preserving exact fabricator sheet dimensions avoids miscalculated shop-floor cuts.",
      },
    ],
    benchmark: "0mm kerf model · Exact fabricator sheet dimensions · Printable pdfmake cut-sheets",
    measuredBenchmarks: [],
    repoOrLiveUrl: OWNER_PROFILE.projects.scrapzero.liveUrl,
    repoOrLiveLabel: "Live Demo ↗",
    tags: ["Node.js", "Piscina", "Upstash Redis", "pdfmake", "React"],
    deepDive: {
      repoVisibility: "Private Client Repo",
      folderOrBoundaryNote:
        "HTTP route validates sheet/piece payloads, checks Upstash Redis for a cached layout, then dispatches CPU-bound guillotine packing to the Piscina pool before streaming a printable pdfmake cut-sheet.",
      codeSnippetTitle: "Sanitized Piscina Worker Dispatch Boundary",
      codeSnippet: `// Offload CPU-bound 2D guillotine glass nesting off the Express event loop
const layout = await piscinaPool.run({
  stockSheet,
  pieces,
  kerfMm: 0,         // Diamond score-and-snap glass: zero kerf loss
  squaringTrimMm: 0, // Preserve exact fabricator sheet dimensions
});`,
    },
  },
  {
    id: "sys-focit",
    slug: "focit-lms",
    name: "FOCIT Digital Ecosystem & LMS",
    domain: "Academic Infrastructure · UNIOSUN",
    constraint:
      "Unifying a public faculty portal, authenticated student LMS workflows, and offline-first study resources without leaking upstream Moodle credentials or breaking on low-bandwidth campus networks.",
    architectureFlow: [
      "focitsa.org / LMS Client",
      "JWT Auth Layer",
      "Moodle BFF",
      "PostgreSQL (Neon) + Redis",
    ],
    solution:
      "Maintains the focitsa.org frontend alongside FOCIT LMS (PostgreSQL on Neon, Redis, JWT auth, and a Moodle BFF layer), offline-first focitsa-kb study base, and FOCITSA QR Code Studio.",
    tradeoffs: [
      {
        id: "fc-tr-1",
        decision: "Moodle BFF layer behind JWT sessions",
        rationale:
          "Decouples client UI contracts from raw Moodle endpoints and keeps upstream service tokens strictly server-side.",
      },
      {
        id: "fc-tr-2",
        decision: "Separate offline-first Knowledge Base (focitsa-kb)",
        rationale:
          "Students can keep studying course materials reliably when campus connectivity drops.",
      },
    ],
    benchmark: "PostgreSQL (Neon) + Redis + Moodle BFF · Offline-first Knowledge Base",
    measuredBenchmarks: [],
    repoOrLiveUrl: OWNER_PROFILE.projects.focitEcosystem.secondaryUrl ?? OWNER_PROFILE.projects.focitEcosystem.liveUrl,
    repoOrLiveLabel: "FOCIT Repo ↗",
    tags: ["PostgreSQL (Neon)", "Redis", "JWT", "Moodle BFF", "Offline-First"],
    deepDive: {
      repoVisibility: "Public Repo",
      folderOrBoundaryNote:
        "Separates public faculty web presence (focitsa.org) from authenticated LMS BFF endpoints and offline study assets.",
      codeSnippetTitle: "Moodle BFF Session & Cache Boundary",
      codeSnippet: `// Validate client JWT before proxying or serving Redis-cached Moodle course manifests
const user = verifyJwtSession(req.headers.authorization);
const courses = await getCachedOrFetchCourses(user.matricId, moodleBffClient);`,
    },
  },
  {
    id: "sys-rightaware-tutor",
    slug: "rightaware-rag",
    name: "RightAware.ng & WhatsApp AI Socratic Tutor",
    domain: "Civic-Tech & EdTech AI",
    constraint:
      "Delivering reliable legal guidance in English and Nigerian Pidgin offline while ensuring an EdTech WhatsApp AI tutor guides STEM reasoning instead of leaking direct homework answers.",
    architectureFlow: [
      "Mobile / WhatsApp Client",
      "Node.js RAG Pipeline",
      "Redis Session State",
      "Guardrailed LLM",
    ],
    solution:
      "RightAware pairs English/Nigerian Pidgin offline rights cards and emergency triage with an embedded AI assistant; WhatsApp Tutor pairs Node.js, RAG, and Redis Socratic prompting guardrails.",
    tradeoffs: [
      {
        id: "ra-tr-1",
        decision: "Offline-first static rights cards paired with online AI assistant",
        rationale:
          "Urgent legal rights lookup must still work when mobile data is unavailable; AI guidance enhances rather than gates core access.",
      },
      {
        id: "ra-tr-2",
        decision: "Redis-backed Socratic state machine for WhatsApp tutoring",
        rationale:
          "Preserves step-by-step hint progression across stateless webhook turns without handing out raw answers.",
      },
    ],
    benchmark: "Bilingual EN/Pidgin offline cards · Node.js RAG + Redis Socratic quiz bot",
    measuredBenchmarks: [],
    repoOrLiveUrl: OWNER_PROFILE.projects.rightaware.liveUrl,
    repoOrLiveLabel: "Live Site ↗",
    tags: ["Node.js", "RAG", "Redis", "Offline-First", "AI Guardrails"],
    deepDive: {
      repoVisibility: "Private Client Repo",
      folderOrBoundaryNote:
        "Combines offline-accessible civic content with stateless Node.js webhook handlers and Redis-backed conversational guardrails.",
      codeSnippetTitle: "Grounded RAG + Session State Pattern",
      codeSnippet: `// Retrieve grounded context + load Redis tutoring state before prompting
const sessionState = await loadTutorSession(userId);
const groundedChunks = await retrieveCourseContext(message);`,
    },
  },
  {
    id: "sys-this-portfolio",
    slug: "portfolio-engine",
    name: "This 3D Adaptive Portfolio & Zero-Trust PA",
    domain: "WebGL + Distributed API · Live",
    constraint:
      "Running 3 full-page Three.js worlds + an AI assistant without React frame-loop jank, WebGL GPU memory leaks, Redis boundary sprawl, or unthrottled LLM API abuse.",
    architectureFlow: [
      "Imperative SceneEngine",
      "Web Worker PoW",
      "Express + Zod",
      "Single-Owner Redis Store",
      "Gemini Gateway",
    ],
    solution:
      "Decoupled Three.js SceneEngine with deterministic GPU disposal, off-thread SHA-256 Hashcash PoW tickets, a CI-enforced single-owner Upstash Redis state store, and L1 local fallback.",
    tradeoffs: [
      {
        id: "pf-tr-1",
        decision: "Imperative Three.js engine over React Three Fiber state loops",
        rationale:
          "Guarantees zero React setState calls inside requestAnimationFrame and explicit geometry/material/texture disposal on world swap.",
      },
      {
        id: "pf-tr-2",
        decision: "Static CI boundary check (check-state-boundary.mjs)",
        rationale:
          "Prevents any route or service from importing Redis directly outside state-store.js, keeping rate limits and locks auditable.",
      },
    ],
    benchmark: "0 setState/frame · 1 WebGL context · Static Redis boundary check enforced",
    measuredBenchmarks: [],
    repoOrLiveUrl: OWNER_PROFILE.identity.githubUrl,
    repoOrLiveLabel: "GitHub (@Donops-07) ↗",
    tags: ["Three.js", "TypeScript", "Zod", "Web Worker PoW", "Upstash Redis"],
    deepDive: {
      repoVisibility: "Public Repo",
      folderOrBoundaryNote:
        "Monorepo split into apps/frontend (imperative Three.js + React HUD), apps/backend (Express + state-store.js), and packages/shared (Zod contracts + owner profile).",
      codeSnippetTitle: "Deterministic GPU Disposal & Single-Owner State Boundary",
      codeSnippet: `// 1. Deterministic Three.js world swap (zero GPU leaks)
this.activeWorld?.dispose();
this.activeWorld = createWorld(nextTheme);
this.activeWorld.mount(this.worldRoot);

// 2. Versioned persona-scoped cache key (${PROFILE_CACHE_VERSION}) in pa.router.ts
const scopedCacheKey = canonicalKey ? \`\${PROFILE_CACHE_VERSION}:\${persona}:\${canonicalKey}\` : "";`,
    },
  },
] as const;

export const DEV_STACK_GROUPS: readonly DevStackGroup[] = [
  {
    id: "stack-core-backend",
    tier: "core",
    tierLabel: "CORE · PRODUCTION",
    category: "Backend, Concurrency & Data",
    items: [
      { id: "t-node", name: "Node.js + Express.js + TypeScript", detail: "Stateless REST gateways, BFF layers, AsyncLocalStorage, Zod validation" },
      { id: "t-piscina", name: "Piscina Worker Threads & pdfmake", detail: "Off-thread CPU parallelism for 2D guillotine nesting & printable cut-sheets" },
      { id: "t-data", name: "PostgreSQL (Neon), MongoDB & Upstash Redis", detail: "Relational LMS schemas, Mongoose models, rate limits, locks & versioned caching" },
    ],
  },
  {
    id: "stack-core-frontend",
    tier: "core",
    tierLabel: "CORE · PRODUCTION",
    category: "Frontend, 3D & Deployment",
    items: [
      { id: "t-react", name: "React + Vite + Semantic HTML", detail: "Dumb UI boundaries, custom hooks, Web Workers, native dialogs & accessibility" },
      { id: "t-three", name: "Three.js / WebGL2 + Canvas", detail: "Imperative scene graphs, shaders, raycasting, and deterministic GPU disposal" },
      { id: "t-cloud", name: "Vercel, Render, Cloudinary & Git", detail: "Edge/API deployments, media pipelines, and CI state-boundary guardrails" },
    ],
  },
  {
    id: "stack-familiar",
    tier: "familiar",
    tierLabel: "FAMILIAR · AI & ACADEMIC",
    category: "Languages, AI Workflows & Tooling",
    items: [
      { id: "t-py-java", name: "Python & Java", detail: "AI/ML foundations, university algorithms/OOP, and STEM peer instruction" },
      { id: "t-ai", name: "RAG Pipelines & Guardrailed LLMs", detail: "Grounded retrieval, prompt guardrails, and graceful local L1 fallback" },
      { id: "t-queues", name: "Upstash QStash, JWT, bcrypt & Multer", detail: "Async queues, stateless auth, and secure file-upload pipelines" },
    ],
  },
] as const;

/* ===========================
   CASUAL VISITOR EXCLUSIVE DATA
   =========================== */
export const CASUAL_STORY_CHAPTERS: readonly CasualStoryChapter[] = [
  {
    id: "story-origins",
    number: "01",
    title: "How I Got Into Software & AI",
    shortTitle: "Software & AI Path",
    image: "/IMG_20251020_114844.jpg",
    imageAlt: "Opeyemi collaborating with fellow student engineers in a lab",
    caption: "Started with backend code on the road toward AI and Machine Learning.",
    story:
      "I want to work in AI and Machine Learning, so I started with backend engineering to learn how real systems work under the hood. After a 14-week backend bootcamp and two internships at Community Innovation Hub in Lagos (ESI in 2025 and SIWES I in 2026), I now build full-stack web apps.",
  },
  {
    id: "story-uniosun",
    number: "02",
    title: "Teaching & Leadership at UNIOSUN",
    shortTitle: "FOCITSA & Tutorials",
    image: "/PXL_20261008_104158635.jpg",
    imageAlt: "Opeyemi teaching university students in a lecture hall",
    caption: "Academic Director II at FOCITSA (2026/2027) and peer STEM tutor.",
    story:
      "I'm a 300-level Computer Science student at Osun State University and Academic Director II for FOCITSA. I helped organize the December 2026 symposium, launch focitsa.org, and run peer tutorials in math, physics, chemistry, Java, and Python.",
  },
  {
    id: "story-factory",
    number: "03",
    title: "Building ScrapZero in Lagos",
    shortTitle: "ScrapZero in Lagos",
    image: "/scrapzero-showcase.png",
    imageAlt: "ScrapZero glass-cutting layout tool built for Muytech Aluminium in Ipaja, Lagos",
    caption: "Solving real workshop problems at Muytech Aluminium, Ipaja.",
    story:
      "Working with glass fabricators at Muytech Aluminium in Ipaja showed me how generic cutting apps miss the way real workshops cut glass. I built ScrapZero around their exact measurements and added printable sheets they can take straight to the floor.",
  },
  {
    id: "story-craft",
    number: "04",
    title: "Building Tools People Actually Use",
    shortTitle: "Useful Everyday Apps",
    image: "/IMG_20251020_115148.jpg",
    imageAlt: "Opeyemi collaborating during a hands-on engineering session",
    caption: "RightAware.ng, Kolawole & Co., and student study tools.",
    story:
      "I like building software that solves a clear, everyday problem. From helping people read their legal rights in English or Pidgin on RightAware.ng, to building a website for Kolawole & Co., to making a WhatsApp tutor that helps students think through homework.",
  },
] as const;

export const CASUAL_HIGHLIGHTS: readonly CasualHighlight[] = [
  {
    id: "casual-tutor",
    eyebrow: "AI FOR LEARNING",
    title: "WhatsApp Study Tutor & Quiz Bot",
    description:
      "A WhatsApp tutor that doesn't just hand out homework answers. It asks guiding questions and gives short practice quizzes so students actually learn.",
  },
  {
    id: "casual-focitsa",
    eyebrow: "CAMPUS & MENTORSHIP",
    title: "FOCITSA Portal, Tutorials & Scholarships",
    description:
      "Running focitsa.org, hosting peer tutorials in math, physics, chemistry, Java, and Python, and sharing vetted tech scholarships and internships.",
    linkUrl: OWNER_PROFILE.projects.focitEcosystem.liveUrl,
    linkLabel: "Visit focitsa.org ↗",
  },
  {
    id: "casual-rightaware",
    eyebrow: "CIVIC IMPACT",
    title: "RightAware.ng: Legal Rights Made Simple",
    description:
      "Plain-language legal info in English and Nigerian Pidgin, with offline rights cards, emergency steps, and an AI guide that works well on low data.",
    linkUrl: OWNER_PROFILE.projects.rightaware.liveUrl,
    linkLabel: "Explore RightAware.ng ↗",
  },
] as const;

export const CASUAL_NOW_ITEMS: readonly { id: string; label: string; detail: string }[] = [
  {
    id: "now-ai",
    label: "LEARNING",
    detail: "Building my fundamentals in AI and Machine Learning.",
  },
  {
    id: "now-campus",
    label: "LEADING",
    detail: "Serving as Academic Director II at FOCITSA and running weekly STEM tutorials.",
  },
  {
    id: "now-building",
    label: "BUILDING",
    detail: "Making practical web apps for Nigerian businesses and students.",
  },
] as const;
