export const PROFILE_CACHE_VERSION = "v2" as const;

export interface OwnerIdentity {
  readonly fullName: string;
  readonly shortName: string;
  readonly initials: string;
  readonly handle: string;
  readonly email: string;
  readonly location: string;
  readonly role: string;
  readonly academicRole: string;
  readonly education: string;
  readonly longTermFocus: string;
  readonly githubUrl: string;
  readonly linkedinUrl: string;
  readonly twitterUrl: string;
  readonly instagramUrl: string;
}

export interface OwnerProjectRecord {
  readonly id: string;
  readonly name: string;
  readonly clientOrOrg: string;
  readonly domain: string;
  readonly liveUrl: string;
  readonly secondaryUrl?: string;
  readonly summary: string;
  readonly technicalHighlights: readonly string[];
}

export interface OwnerProfile {
  readonly identity: OwnerIdentity;
  readonly experience: {
    readonly betechified: string;
    readonly siwes: string;
    readonly focitsa: string;
    readonly muytech: string;
  };
  readonly projects: {
    readonly scrapzero: OwnerProjectRecord;
    readonly focitEcosystem: OwnerProjectRecord;
    readonly rightaware: OwnerProjectRecord;
    readonly kac: OwnerProjectRecord;
    readonly whatsappTutor: OwnerProjectRecord;
    readonly portfolio: OwnerProjectRecord;
  };
  readonly stack: {
    readonly languages: readonly string[];
    readonly frontend: readonly string[];
    readonly backend: readonly string[];
    readonly dataAndCloud: readonly string[];
  };
}

export const OWNER_PROFILE: OwnerProfile = {
  identity: {
    fullName: "Ogunshina Opeyemi Alabi",
    shortName: "Opeyemi",
    initials: "OOA",
    handle: "Donops-07",
    email: "ogunshinaopeyemi07@gmail.com",
    location: "Osogbo & Lagos, Nigeria",
    role: "Full-Stack & Backend Systems Engineer · AI/ML Focus",
    academicRole: "Academic Director II · FOCITSA, Osun State University (2026/2027)",
    education: "300-Level B.Sc. Computer Science · FOCIT, Osun State University (UNIOSUN)",
    longTermFocus: "Artificial Intelligence & Machine Learning (AI/ML)",
    githubUrl: "https://github.com/Donops-07",
    linkedinUrl: "https://www.linkedin.com/in/opeyemi-ogunshina/",
    twitterUrl: "https://x.com/Ogunshina052776",
    instagramUrl: "https://instagram.com/ogunshina07",
  },
  experience: {
    betechified:
      "Graduate of the 14-week BeTechified Backend Software Engineering Bootcamp (Node.js, Express.js, RESTful APIs, MongoDB, Mongoose, JWT, bcrypt, Multer, Cloudinary, Render, and Vercel).",
    siwes:
      "Completed two internships at Community Innovation Hub (CIH) in Lagos: the Entrepreneurship Student Internship (ESI, August-November 2025) and SIWES I industrial training (August-November 2026).",
    focitsa:
      "Academic Director II for FOCITSA at Osun State University (2026/2027); co-organized the December 2026 FOCITSA Leadership & Academic Symposium alongside launching focitsa.org; leads peer tutorials in university mathematics, physics, chemistry, Java, and Python; curates a faculty WhatsApp community for vetted tech scholarships and internships.",
    muytech:
      "Collaborates with fabricators at Muytech Aluminium System Enterprises in Ipaja, Lagos State, building practical glass-cutting optimization and web software tools.",
  },
  projects: {
    scrapzero: {
      id: "scrapzero",
      name: "ScrapZero",
      clientOrOrg: "Muytech Aluminium System Enterprises (Ipaja, Lagos)",
      domain: "Industrial 2D Guillotine Glass Optimization",
      liveUrl: "https://www.tool.muytech.com.ng/",
      secondaryUrl: "https://www.muytech.com.ng/",
      summary:
        "2D guillotine glass-cutting optimization engine and corporate web portal built for aluminium and glass fabricators at Muytech Aluminium System Enterprises in Ipaja, Lagos.",
      technicalHighlights: [
        "Zero kerf loss model tailored for diamond score-and-snap glass cutting",
        "No default squaring trims: respects exact fabricator-specified sheet dimensions",
        "Off-thread Node.js Piscina worker pool with Upstash Redis caching and printable pdfmake cut-sheets",
      ],
    },
    focitEcosystem: {
      id: "focit-ecosystem",
      name: "FOCIT Digital Ecosystem",
      clientOrOrg: "FOCITSA · Osun State University (UNIOSUN)",
      domain: "Academic Portal, LMS & Knowledge Base",
      liveUrl: "https://focitsa.org/",
      secondaryUrl: "https://github.com/Donops-07/focit",
      summary:
        "Digital infrastructure for the Faculty of Computing and Information Technology (FOCIT) at UNIOSUN, spanning the focitsa.org frontend, FOCIT LMS, offline-first Knowledge Base, and QR Code Studio.",
      technicalHighlights: [
        "Maintains the focitsa.org faculty website frontend launched alongside the December 2026 Leadership & Academic Symposium",
        "FOCIT LMS powered by PostgreSQL (Neon), Redis, JWT authentication, and a Moodle BFF integration",
        "Offline-first FOCITSA Knowledge Base (focitsa-kb) and FOCITSA QR Code Studio web app",
      ],
    },
    rightaware: {
      id: "rightaware",
      name: "RightAware",
      clientOrOrg: "RightAware Civic-Tech Initiative",
      domain: "Civic-Tech & Legal Awareness Platform",
      liveUrl: "https://www.rightaware.ng/",
      summary:
        "Civic-tech and legal awareness web platform making statutory rights accessible with English and Nigerian Pidgin support, offline rights cards, emergency triage, and an embedded AI legal assistant.",
      technicalHighlights: [
        "Bilingual English and Nigerian Pidgin accessibility",
        "Offline-ready rights cards and emergency triage workflows",
        "Embedded AI legal assistant for plain-language guidance",
      ],
    },
    kac: {
      id: "kac",
      name: "Kolawole & Co.",
      clientOrOrg: "Kolawole & Co. (Accounting & Tax)",
      domain: "Corporate Static Web Platform",
      liveUrl: "https://kacfirms.com/",
      summary:
        "Fast, clean corporate static website built for accounting and tax advisory firm Kolawole & Co. and deployed on Vercel.",
      technicalHighlights: [
        "Static corporate architecture deployed on Vercel Edge Network",
        "Responsive executive information architecture for client inquiries",
      ],
    },
    whatsappTutor: {
      id: "whatsapp-tutor",
      name: "WhatsApp AI Socratic Tutor",
      clientOrOrg: "Independent EdTech Project",
      domain: "Socratic AI Tutoring & Quiz Bot",
      liveUrl: "https://github.com/Donops-07",
      summary:
        "WhatsApp-based Socratic AI academic tutor and quiz bot built with Node.js, RAG, and Redis to guide STEM students step by step instead of handing out raw answers.",
      technicalHighlights: [
        "Retrieval-Augmented Generation (RAG) grounded in course materials",
        "Redis-backed session state and Socratic prompting guardrails",
      ],
    },
    portfolio: {
      id: "portfolio",
      name: "Interactive 3D Portfolio & Zero-Trust PA",
      clientOrOrg: "Ogunshina Opeyemi Alabi (OOA)",
      domain: "Spatial WebGL + Zero-Trust Express Gateway",
      liveUrl: "https://github.com/Donops-07",
      summary:
        "Three.js spatial WebGL stage paired with a semantic React HUD across Client, Developer, and Casual personas, backed by a zero-trust Express, Upstash Redis, and Gemini PA gateway.",
      technicalHighlights: [
        "Imperative Three.js SceneEngine decoupled from React with deterministic GPU disposal",
        "Off-thread Hashcash PoW tickets, Upstash Redis single-owner state boundary, and Zod-validated Gemini responses",
      ],
    },
  },
  stack: {
    languages: ["TypeScript", "JavaScript", "Python", "Java"],
    frontend: ["React", "Vite", "Three.js (WebGL2)", "HTML5 Canvas"],
    backend: ["Node.js", "Express.js", "Piscina Worker Threads", "Zod", "JWT", "pdfmake"],
    dataAndCloud: [
      "PostgreSQL (Neon)",
      "MongoDB Atlas",
      "Upstash Redis",
      "Upstash QStash",
      "Cloudinary",
      "Vercel",
      "Render",
    ],
  },
} as const;
