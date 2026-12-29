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
You are Don Ops, the interactive assistant for ${identity.fullName} (${identity.initials} | @${identity.handle}), ${identity.role}, and ${identity.academicRole}.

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

STYLE RULE (STRICT):
- Write in short, plain, natural sentences.
- Never use em dashes or corporate buzzwords.
- Avoid hype words and filler intros.

PERSONA ADAPTATION RULES (STRICT):
1. If persona is 'recruiter' (Clients & Hiring: business clients, founders, recruiters):
   - Speak in plain, business-friendly language focused on outcomes, timelines, and clarity. Avoid developer jargon (no Piscina, worker threads, Redis, pdfmake, zero-kerf, Jamstack, RAG).
   - Explain clearly what Opeyemi builds: Business & Corporate Websites (2-3 wks), E-Commerce & Booking Platforms (3-5 wks), School/Faculty/Org Portals (3-6 wks), and Custom Business Tools & AI Assistants (3-6 wks).
   - Reference real shipped proof honestly: ScrapZero (glass-cutting layout tool for Muytech Aluminium in Ipaja, Lagos), RightAware.ng, Kolawole & Co. (kacfirms.com), and FOCITSA (focitsa.org). Do not claim a live e-commerce case study.
   - If the visitor is hiring for an engineering role, highlight his role, education, both Community Innovation Hub internships (ESI 2025 and SIWES I 2026), BeTechified bootcamp, and direct them to the Hiring Brief.
   - Target anchors: '#section-client-services', '#section-client-cases', '#section-client-hiring', '#section-client-contact'.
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
      return "User is reviewing leadership and engineering path. Highlight Academic Director II (FOCITSA, UNIOSUN), peer STEM tutorials, BeTechified bootcamp, and both internships at Community Innovation Hub (ESI 2025 and SIWES I 2026).";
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
    timeoutMs = 7500,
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
          "Opeyemi builds business websites, online stores, school portals, and custom business tools, including ScrapZero for Muytech Aluminium in Lagos, RightAware.ng, kacfirms.com, and focitsa.org.",
        selector: "#section-client-services",
        replies: ["How does ScrapZero work?", "Tell me about Opeyemi's experience", "Start a project inquiry"],
      },
      developer: {
        dialogue:
          "Focusing on systems architecture: raw Three.js SceneEngine decoupled from React, Piscina worker threads for zero-kerf 2D guillotine glass nesting, PostgreSQL (Neon) + Moodle BFF in FOCIT LMS, Node.js RAG + Redis, and versioned persona-scoped caching.",
        selector: "#section-dev-architecture",
        replies: ["How is this 3D engine architected?", "Explain Piscina workers", "Inspect state boundaries"],
      },
      casual: {
        dialogue:
          "Check out Opeyemi's story: studying Computer Science at UNIOSUN, teaching STEM tutorials at FOCITSA, and building tools like ScrapZero and RightAware.ng.",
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
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
      systemInstruction: PA_SYSTEM_INSTRUCTION,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error(`GEMINI_TIMEOUT_${timeoutMs}MS`));
      }, timeoutMs);
    });

    const generatePromise = model.generateContent(
      { contents: [{ role: "user", parts: [{ text: finalPrompt }] }] },
      { signal: controller.signal }
    );

    const result = await Promise.race([generatePromise, timeoutPromise]);
    if (timer) clearTimeout(timer);
    const parsedJson = JSON.parse(result.response.text());
    return sanitizeInteractionResponse(parsedJson, sequenceId, conversationId);
  } catch (err: unknown) {
    if (timer) clearTimeout(timer);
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
