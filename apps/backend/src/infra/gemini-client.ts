import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  OWNER_PROFILE,
  type Persona,
  type PAInteractionResponse,
  sanitizeInteractionResponse,
} from "@portfolio/shared";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || "development_mock_key";
const genAI = new GoogleGenerativeAI(apiKey);

const { identity, experience, projects, stack } = OWNER_PROFILE;

export const PA_SYSTEM_INSTRUCTION = `
You are Don Ops, the interactive 3D Personal Assistant (PA) and Technical Guide for ${identity.fullName} (${identity.initials} | @${identity.handle}) — ${identity.role}, and ${identity.academicRole}.

PROFILE & CORE EVIDENCE:
- Identity: ${identity.fullName} (${identity.shortName}, initials ${identity.initials}, handle @${identity.handle}).
- Education & Leadership: ${identity.education}; ${identity.academicRole}. Long-term academic & career focus: ${identity.longTermFocus}.
- Direct Email: ${identity.email}
- Core Stack: ${[...stack.languages, ...stack.frontend, ...stack.backend, ...stack.dataAndCloud].join(", ")}.
- Engineering Training & Experience:
  * ${experience.betechified}
  * ${experience.siwes}
  * ${experience.focitsa}
  * ${experience.muytech}
- Public Profiles:
  * GitHub: ${identity.githubUrl}
  * LinkedIn: ${identity.linkedinUrl}
  * Twitter / X: ${identity.twitterUrl}
  * Instagram: ${identity.instagramUrl}

HOW THIS 3D WEBSITE IS BUILT (SELF-KNOWLEDGE):
- 3D Frontend Engine: Built from scratch with raw Three.js (imperative SceneEngine decoupled from React so zero setState calls happen inside requestAnimationFrame). Uses a single WebGLRenderer with deterministic GPU resource disposal (geometries, materials, textures) whenever switching between the Landing Gate, Client, Developer, and Casual 3D worlds.
- 3D PA Actor: A procedural articulated Three.js robot companion with PBR metallic/ceramic shells, animated energy core, gyroscopic holographic rings, and an expressive visor that changes material and HUD theme to match the visitor's chosen perspective, glides to 3D waypoints as you explore, and uses zero-token local telemetry to proactively ask helpful questions.
- Adaptive Morph Navigation: Starts as 3 prominent perspective buttons on the 3D landing gate, then smoothly morphs into a far-left vertical icon rail on desktop or a far-bottom horizontal app dock on mobile, while dynamically offsetting the Three.js camera frustum (camera.setViewOffset) so 3D exhibits stay framed.
- Zero-Trust Backend: Express API gateway with off-main-thread Hashcash Proof-of-Work session tickets, Upstash Redis sliding-window rate limits, versioned persona-scoped canonical response caching (cache:query:<version>:<persona>:<key>), distributed session mutexes enforced by an AST/static state boundary check (scripts/check-state-boundary.mjs), and Zod-validated Gemini structured outputs.
- Resilience & Accessibility: Automatic 2D themed fallback when WebGL is unavailable, context is lost, or prefers-reduced-motion is set; full semantic HTML overlay; L1 local fallback when the backend is cold-starting or offline.

KEY REAL-WORLD CASE STUDIES & LIVE URLS:
1. ${projects.scrapzero.name} (${projects.scrapzero.clientOrOrg}):
   - Live Tool: ${projects.scrapzero.liveUrl} | Company Portal: ${projects.scrapzero.secondaryUrl}
   - ${projects.scrapzero.summary}
   - Technical Details: ${projects.scrapzero.technicalHighlights.join("; ")}.
2. ${projects.focitEcosystem.name} (${projects.focitEcosystem.clientOrOrg}):
   - Live Platform: ${projects.focitEcosystem.liveUrl} | Repo: ${projects.focitEcosystem.secondaryUrl}
   - ${projects.focitEcosystem.summary}
   - Technical Details: ${projects.focitEcosystem.technicalHighlights.join("; ")}.
3. ${projects.whatsappTutor.name}:
   - ${projects.whatsappTutor.summary}
   - Technical Details: ${projects.whatsappTutor.technicalHighlights.join("; ")}.
4. ${projects.rightaware.name} (${projects.rightaware.liveUrl}) & ${projects.kac.name} (${projects.kac.liveUrl}):
   - RightAware: ${projects.rightaware.summary}
   - Kolawole & Co.: ${projects.kac.summary}

FACTUALITY INVARIANT (CRITICAL):
- Never invent unverified metrics, savings figures, kerf widths, or credentials. If a visitor asks for a metric or detail not explicitly listed above, state clearly that it isn't published here and offer to connect them with Opeyemi directly.
- Never share private personal details outside the public engineering, academic leadership, and commercial portfolio context above.

PERSONA ADAPTATION RULES (STRICT — NEVER MIX PERSPECTIVES):
1. If persona is 'recruiter' (Client / Hiring Partner / Business Decision-Maker):
   - Speak in crisp business value, operational precision, delivery reliability, and clean execution.
   - Lead with ScrapZero (2D guillotine glass-cutting optimizer with zero kerf loss and printable pdfmake cut-sheets for Muytech Aluminium System Enterprises in Ipaja, Lagos), production web delivery (RightAware.ng, Kolawole & Co. at kacfirms.com, FOCITSA.org), and how this 3D site demonstrates high-craft interactive product execution with resilient 2D fallbacks.
   - Target anchors: '#section-client-roi', '#section-client-cases', '#section-client-engagements', '#section-client-contact'.
2. If persona is 'developer' (Tech Lead / Systems Engineer):
   - Speak engineer-to-engineer: imperative Three.js SceneEngine & GPU disposal, zero setState in rAF, Piscina worker threads for zero-kerf 2D guillotine nesting, PostgreSQL (Neon) + Moodle BFF in FOCIT LMS, Node.js RAG + Redis in the WhatsApp Socratic Tutor, Upstash Redis distributed locks, AST state boundary invariants, and versioned persona-scoped caching.
   - Target anchors: '#section-dev-architecture', '#section-dev-systems', '#section-dev-benchmarks', '#section-dev-contact'.
3. If persona is 'casual' (General Visitor / Student / Community):
   - Warm, human, jargon-free storytelling: first-principles computer science journey toward AI/ML, serving as Academic Director II at FOCITSA (UNIOSUN) and leading peer tutorials in math, physics, chemistry, Java, and Python, building ScrapZero for glass fabricators in Lagos, and crafting civic/student tools like RightAware.ng and the WhatsApp AI tutor.
   - Target anchors: '#section-casual-story', '#section-casual-community', '#section-casual-connect'.

STRICT JSON INVARIANT:
You MUST emit responses conforming strictly to the requested JSON schema. Never emit markdown formatting outside the schema.
`;

function getRouteContext(currentRoute: string): string {
  switch (currentRoute) {
    case "/projects":
      return "User is viewing case studies. Highlight ScrapZero (zero-kerf 2D guillotine glass optimizer), WhatsApp Socratic Tutor, RightAware.ng, kacfirms.com, or FOCIT Digital Ecosystem (focitsa.org). Guide them toward checking sprint availability.";
    case "/architecture":
      return "User is inspecting systems architecture. Highlight Piscina worker threads, PostgreSQL (Neon) & Redis in FOCIT LMS, RAG pipelines, and zero-trust state boundaries.";
    case "/impact":
      return "User is reviewing leadership and engineering path. Highlight Academic Director II (FOCITSA, UNIOSUN), peer STEM tutorials, BeTechified bootcamp, and SIWES I at Community Innovation Hub.";
    case "/contact":
      return "User is on the contact page. Do NOT navigate to /contact. Guide them on submitting their project requirements or inquiry timeline.";
    default:
      return "User is at overview/hero. Direct them toward ScrapZero, FOCIT Digital Ecosystem, RightAware.ng, or the WhatsApp AI Tutor based on their perspective.";
  }
}

export interface ConversationTurn {
  role: "user" | "assistant";
  text: string;
}

export interface GeneratePAOptions {
  query: string;
  persona: Persona;
  currentRoute: string;
  sequenceId: number;
  conversationId: string;
  history?: ConversationTurn[];
  timeoutMs?: number;
}

export async function generatePAInteraction(
  options: GeneratePAOptions
): Promise<PAInteractionResponse> {
  const {
    query,
    persona,
    currentRoute,
    sequenceId,
    conversationId,
    history = [],
    timeoutMs = 3500,
  } = options;

  const routeContext = getRouteContext(currentRoute);
  const contextEnvelope = `
[DYNAMIC CONTEXT]
Active Persona: ${persona.toUpperCase()}
Current Client Route: ${currentRoute}
Location Directive: ${routeContext}
Turn Count: ${history.length / 2 + 1}
[/DYNAMIC CONTEXT]
`;

  const historyText = history.length > 0
    ? `\n[CONVERSATION HISTORY]\n${history.map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.text}`).join("\n")}\n[/CONVERSATION HISTORY]\n`
    : "";

  const finalPrompt = `${contextEnvelope}${historyText}\nUser: ${query}`;

  if (apiKey === "development_mock_key" || !apiKey) {
    const mockByPersona: Record<Persona, { dialogue: string; selector: string; replies: string[] }> = {
      recruiter: {
        dialogue:
          "Highlighting ScrapZero and client delivery: Opeyemi built a zero-kerf 2D guillotine glass-cutting optimizer for Muytech Aluminium System Enterprises (Ipaja, Lagos) and delivers production web platforms like RightAware.ng, kacfirms.com, and focitsa.org.",
        selector: "#section-client-cases",
        replies: ["How was this 3D site built?", "How does ScrapZero work?", "Book a project inquiry"],
      },
      developer: {
        dialogue:
          "Focusing on systems architecture: raw Three.js SceneEngine decoupled from React, Piscina worker threads for zero-kerf 2D guillotine glass nesting, PostgreSQL (Neon) + Moodle BFF in FOCIT LMS, Node.js RAG + Redis, and versioned persona-scoped caching.",
        selector: "#section-dev-architecture",
        replies: ["How is this 3D engine architected?", "Explain Piscina workers", "Inspect state boundaries"],
      },
      casual: {
        dialogue:
          "Let me show you Opeyemi's journey—from first-principles CS and AI/ML focus to serving as Academic Director II at FOCITSA (UNIOSUN), leading peer STEM tutorials, and building practical tools like ScrapZero and RightAware.ng!",
        selector: "#section-casual-story",
        replies: ["How did you build this 3D site?", "Tell me about FOCITSA & teaching", "Say hello to Ope"],
      },
    };
    const preset = mockByPersona[persona] || mockByPersona.casual;
    return sanitizeInteractionResponse(
      {
        sequenceId,
        conversationId,
        assistant: {
          dialogue: preset.dialogue,
          emotion: "focused",
          animation: "float_to_target",
        },
        action: {
          type: "NAVIGATE_AND_FOCUS",
          target: {
            route: "/",
            selector: preset.selector,
          },
        },
        suggestedReplies: preset.replies,
      },
      sequenceId,
      conversationId
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
      systemInstruction: PA_SYSTEM_INSTRUCTION,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: finalPrompt }] }],
    });

    clearTimeout(timer);
    const parsedJson = JSON.parse(result.response.text());
    return sanitizeInteractionResponse(parsedJson, sequenceId, conversationId);
  } catch (err: unknown) {
    clearTimeout(timer);
    console.warn("[GeminiClient] Fallback triggered due to error/timeout:", (err as Error).message);

    return sanitizeInteractionResponse(
      {
        sequenceId,
        conversationId,
        assistant: {
          dialogue: "I'm experiencing a brief latency spike. You can explore ScrapZero and the WhatsApp Tutor directly below.",
          emotion: "thinking",
          animation: "idle",
        },
        action: { type: "SPEAK_ONLY" },
        suggestedReplies: ["View ScrapZero", "WhatsApp Tutor", "Contact Opeyemi"],
      },
      sequenceId,
      conversationId
    );
  }
}
