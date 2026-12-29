# Opeyemi Portfolio (`opeyemi-portfolio`)

Interactive multi-perspective portfolio for **Ogunshina Opeyemi Alabi (OOA / @Donops-07)** — Full-Stack & Backend Software Engineer (AI/ML focus) and Academic Director II at FOCITSA, Osun State University.

Three tailored experiences share one monorepo and one validated data contract:

| View | URL | Purpose |
| :--- | :--- | :--- |
| **Landing Gate** | `/` | Role summary & perspective picker with sculptural 3D assistant orb |
| **Clients & Hiring** | `/?persona=client` | Services (websites, e-commerce, portals, custom tools), live case studies, scoped ScrapZero ROI estimator, Recruiter Hiring Brief, and Contact Form with `Client Project` / `Hiring / Role` toggle |
| **Developer** | `/?persona=developer` | Direct Resume/GitHub/LinkedIn links, interactive 16-key 3D systems deck, 4-part case studies (Constraint, Architecture Flow, Trade-offs, Verified Proof), URL-synced `<dialog>` technical deep dives (`?persona=developer&project=scrapzero`), and `Core vs. Familiar` stack matrix |
| **Casual / Visitor** | `/?persona=casual` | Crisp editorial bento layout showcasing story photos, campus teaching, community leadership, and jargon-free project summaries |

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["apps/frontend (React 18 + Vite + Three.js)"]
    UI["Persona Views & ContactForm"]
    SE["Imperative SceneEngine (Single WebGLRenderer)"]
    POW["pow-worker.ts (Hashcash SHA-256)"]
    L1["L1 Local Intent Engine"]
  end

  subgraph Shared["packages/shared (@portfolio/shared)"]
    Profile["OWNER_PROFILE + Zod Contracts + Site Manifest"]
  end

  subgraph Backend["apps/backend (Express + TypeScript)"]
    API["API Gateway (trust proxy, 16KB clamp, Helmet)"]
    Auth["Fail-Closed Session Auth (HMAC + IP + TTL)"]
    State["state-store.js (Single Redis State Owner)"]
    Gemini["Gemini Structured JSON Client"]
    Mongo["contact-store.ts (Mongoose Persistence)"]
  end

  Redis[("Upstash Redis")]
  DB[("MongoDB Atlas")]

  UI --> L1
  UI --> POW
  POW -->|"POST /api/v1/session/challenge"| API
  UI -->|"POST /api/v1/pa/interaction"| API
  UI -->|"POST /api/v1/contact"| API
  API --> Auth
  Auth --> State
  API --> Gemini
  API --> Mongo
  State --> Redis
  Mongo --> DB
  Shared -.-> Client
  Shared -.-> Backend
```

### Enforced State Boundary Invariant
Only `apps/backend/src/conversation-state/state-store.js` may import `apps/backend/src/infra/authoritative-state-client.js`. Every rate limit, 24h IP quota, session mutex (local re-entrant + token-verified Redis lock), PoW replay ledger, contact idempotency key, and persona-scoped query cache goes through this single owner.

Run the static guardrail at any time:
```bash
npm run check:boundary
```

---

## Monorepo Structure

```text
apps/
  frontend/   # React 18, Vite, Three.js SceneEngine, Web Worker PoW, semantic views
  backend/    # Express API gateway, fail-closed HMAC sessions, state-store.js, Gemini & MongoDB
packages/
  shared/     # Zod contracts, site-manifest.json anchor allowlist, NLP stemmer, OWNER_PROFILE
scripts/
  check-state-boundary.mjs  # Static import boundary check enforced in CI
.github/
  workflows/ci.yml          # Automated check:boundary, build, and test pipeline
```

---

## Local Setup

### Prerequisites
- Node.js 22+
- npm 11+ (monorepo workspaces via Turborepo)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy the example env files:
```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
```
Key backend variables:
- `PORT` (default `4000`)
- `CLIENT_ORIGIN` (e.g. `http://localhost:5173`)
- `SESSION_HMAC_SECRET` (**required** in production, >= 16 chars)
- `REDIS_URL` (optional locally — bounded TTL-evicted in-memory fallback activates when Redis is unavailable)
- `MONGODB_URI` (required for `POST /api/v1/contact` persistence — returns `503` if unavailable instead of faking success)
- `GEMINI_API_KEY` / `GEMINI_MODEL` (optional locally — L1 local engine answers core intents)
- `CLOUDFLARE_TURNSTILE_SECRET_KEY` (required only if authenticating via Turnstile token instead of PoW)

Key frontend variables:
- `VITE_API_BASE_URL` (set to your deployed backend `/api/v1` URL for split Vercel + Render deploys; defaults to `/api/v1` for Vite proxy or same-origin rewrites)

### 3. Build, check, test & run
```bash
npm run check:boundary
npm run build
npm test
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API Gateway: `http://localhost:4000`

---

## What I'd Improve Next
1. Replace the local `Ogunshina-Opeyemi-Resume.pdf` and `scrapzero-showcase.png` placeholders with final published assets and reconcile all public contact details across resume and site.
2. Add Playwright E2E smoke tests covering persona deep-linking, mobile viewport overflow, and the `<dialog>` deep-dive modal.
3. Add transactional email notification (e.g., Resend/Brevo) alongside MongoDB persistence when new contact leads are created.
4. Capture and publish real measured production benchmarks for ScrapZero inside `DEV_SYSTEM_SPECS.measuredBenchmarks`.
