# System Architecture Document (SAD)
## Interactive Portfolio & AI Navigation Assistant (Zero-Trust Backend)

**Version:** 1.0.0  
**Status:** Approved for Implementation  
**Architectural Baseline:** Node.js, Express, Upstash Redis, MongoDB Atlas, Google Gemini API, Vercel, Render.

---

## 1. System Topology & Deployment Architecture

```
[ Visitor Browser (Vercel CDN) ]
           │
           │ 1. HTTPS / WAF / Cloudflare Turnstile
           ▼
[ Express API Gateway (Render Web Service) ]
   ├── [ Security Middleware: Rate Limit, PoW, Session Auth ]
   ├── [ Intent Resolver: Canonical NLP Stemmer + Jaccard Index ]
   ├── [ State Store: src/conversation-state/state-store.js ]
   │         │
   │         ├── (Sub-millisecond State / Cache) ──► [ Upstash Redis (Serverless / TLS) ]
   │         └── (Persistent Audit / Contacts)   ──► [ MongoDB Atlas (Replica Set) ]
   │
   └── [ Fallback / LLM Service: Zod-Bounded Tool Calling ] ──► [ Google Gemini API ]
```

### Component Placement & Network Optimization
* **Client Tier (Frontend):** Deployed to **Vercel Edge Network**. Static assets, compiled sitemap manifest, and heuristic client router are served from Edge locations with HTTP/2 and asset compression. Custom domain DNS routed through Cloudflare / Vercel DNS.
* **API Tier (Backend):** Deployed to **Render Web Service** (Node.js LTS runtime). Located in the same geographic region as database clusters (`us-east` or `eu-central`) to guarantee sub-15ms intra-service network hops.
  * *Cold Start Mitigation:* Internal keep-alive ping or external monitor checks `GET /healthz` every 10 minutes to maintain active worker threads.
  * *CORS Policy:* Strict origin binding restricted to the Vercel production domain and local development (`localhost:5173`, `localhost:3000`).
* **Authoritative State Store (Redis):** Hosted on **Upstash Redis** (low-latency REST/TCP Redis). Houses sliding-window rate limiters, dual-key quota ledgers, in-memory mutex locks, and canonical response caches.
* **Persistent Storage (MongoDB Atlas):** Multi-region M0/M2 replica set. Stores contact form leads, static portfolio project records, and anonymized interaction audit logs.
* **External Intelligence:** **Google Gemini API** (`gemini-1.5-flash` or `gemini-2.0-flash`) accessed via official Google Gen AI SDK utilizing constrained structured output decoding (`responseSchema`).

---

## 2. Data Models & State Definitions

In strict conformance with [.agents/rules/state-invariants.md](file:///c:/Users/PC/Desktop/OneDrive/Documents/opeyemi-portfolio/.agents/rules/state-invariants.md), all state transitions and client accesses are restricted exclusively to `src/conversation-state/state-store.js`.

### 2.1 Redis Key-Value & Ledger Schema

| Key Pattern | Data Type | TTL | Purpose / Invariant |
| :--- | :--- | :--- | :--- |
| `rl:ip:<ip_address>` | String (Integer) | 60s | Token bucket / Sliding window counter. Hard cap: 5 req/min. |
| `quota:ip:<ip_address>:24h` | String (Integer) | 86400s (24h) | Cumulative LLM calls per IP. Max: 10 calls. Upon breach, client enters `DEGRADED` mode. |
| `session:<session_id>:meta` | Hash | 1800s (30m) | Ephemeral session state: `{ ip, credits_left: 8, created_at, degraded: boolean }`. |
| `lock:session:<session_id>` | String | 10s | Synchronous distributed mutex (`SET NX EX`) to prevent parallel socket exhaustion. |
| `cache:query:<canonical_token_key>` | String (JSON) | 604800s (7d) | Normalized stem cache payload (e.g., `stack:tech:use`). |
| `circuit:daily_spend:<YYYY-MM-DD>` | String (Float) | 172800s (48h) | Real-time dollar / token expenditure counter against Gemini API. |

### 2.2 MongoDB Schemas

#### A. Contact Leads (`contacts`)
```ts
interface IContactLead {
  _id: ObjectId;
  name: string;
  email: string;
  message: string;
  persona: 'recruiter' | 'developer' | 'casual';
  ipHash: string; // SHA-256 of IP for privacy-compliant deduplication
  status: 'UNREAD' | 'REPLIED' | 'ARCHIVED';
  createdAt: Date;
}
```

#### B. Interaction Audit Log (`interaction_logs`)
```ts
interface IInteractionAudit {
  _id: ObjectId;
  sessionId: string;
  ipHash: string;
  rawQuery: string;
  canonicalKey: string;
  resolutionSource: 'CLIENT_HEURISTIC' | 'CACHE_HIT' | 'STATIC_DEGRADED' | 'GEMINI_LLM';
  actionType: 'NAVIGATE_AND_FOCUS' | 'FILTER_VIEW' | 'OPEN_MODAL' | 'SPEAK_ONLY';
  latencyMs: number;
  tokensConsumed: number;
  createdAt: Date;
}
```

---

## 3. API Contracts & Error Boundaries

### 3.1 Endpoint Specifications

#### 1. Session Handshake & Challenge Verification
* **Route:** `POST /api/v1/session/challenge`
* **Purpose:** Issue an HMAC-signed session ticket upon valid Cloudflare Turnstile token or Hashcash PoW proof.
* **Request:**
  ```json
  {
    "turnstileToken": "0.xxxxxx.yyyyyy",
    "powProof": { "nonce": "4819283", "challenge": "hashcash_challenge_seed" }
  }
  ```
* **Response `200 OK`:**
  ```json
  {
    "sessionTicket": "eyJh...<HMAC-signed-jwt-or-ticket>",
    "expiresAt": 1773294800,
    "creditsRemaining": 8
  }
  ```
* **Failure Statuses:**
  * `400 Bad Request`: Missing proof payload.
  * `403 Forbidden`: Invalid Turnstile verification or PoW difficulty violation.
  * `429 Too Many Requests`: IP has exceeded session acquisition limit (max 3 sessions / hour).

---

#### 2. PA Interaction & Autonomous Navigation
* **Route:** `POST /api/v1/pa/interaction`
* **Headers:** `X-Session-Ticket: <ticket_string>`, `Content-Type: application/json`
* **Request Payload (Zod Enforced):**
  ```json
  {
    "query": "Show me your distributed backend systems",
    "persona": "developer",
    "currentRoute": "/about"
  }
  ```
* **Response `200 OK` (Standard Intent-Action Protocol):**
  ```json
  {
    "sequenceId": 1042,
    "conversationId": "sess_89f02b1c",
    "assistant": {
      "dialogue": "Navigating to backend architectures. Highlighting distributed state boundaries.",
      "emotion": "focused",
      "animation": "float_to_target"
    },
    "action": {
      "type": "NAVIGATE_AND_FOCUS",
      "target": {
        "route": "/projects",
        "selector": "#section-backend-systems",
        "scrollBehavior": "smooth",
        "offsetPx": -64
      },
      "filter": {
        "category": "backend",
        "tags": ["distributed-systems", "nodejs"]
      },
      "highlight": {
        "elementId": "card-state-store",
        "durationMs": 3500
      }
    },
    "suggestedReplies": [
      "Explain the distributed state boundary",
      "Download resume",
      "Contact Opeyemi"
    ]
  }
  ```
* **Response `200 OK` (Degraded / Quota Exhausted Soft-Fallback):**
  ```json
  {
    "sequenceId": 1043,
    "conversationId": "sess_89f02b1c",
    "assistant": {
      "dialogue": "I've reached my live query limit for this session, but you can jump directly using the buttons below.",
      "emotion": "neutral",
      "animation": "idle"
    },
    "action": {
      "type": "SPEAK_ONLY"
    },
    "suggestedReplies": ["View Backend Projects", "Contact", "Download Resume"]
  }
  ```
* **Error Status Codes & Recovery:**
  * `400 Bad Request`: Zod validation failure (e.g. query > 256 characters, invalid persona enum).
  * `401 Unauthorized`: Missing, expired, or tampered session ticket.
  * `413 Payload Too Large`: Inbound JSON exceeds 512 bytes.
  * `429 Too Many Requests`: Inbound IP breached sliding window (5 req/min). Client pauses for 60 seconds.
  * `500 Internal Error`: Internal fault caught by global boundary. Returns sanitized generic `SPEAK_ONLY` fallback payload to prevent frontend UI freeze.

---

## 4. CI/CD Pipeline & Architectural Governance

### 4.1 Strict Architectural Boundary Enforcement
Before any commit or deployment, the repository enforces state invariants via git hooks and GitHub Actions:

```
[ Git Commit ] ──► [ Husky Pre-commit ] ──► [ node scripts/check-state-boundary.mjs ]
                                         └── [ ESLint & TypeScript Typecheck ]
                                                         │
                                                         ▼
[ Pull Request ] ──► [ GitHub Actions CI Workflow ]
                      ├── 1. Boundary Verification (Fails if unauthorized state client imports exist)
                      ├── 2. Zod Contract & Parser Unit Tests
                      ├── 3. Canonical Stemmer & Jaccard Fuzzing Tests
                      └── 4. Supertest API Integration Suite
                                 │
                                 ▼ (Merged to main)
                 [ Automated CD Rollout ]
                 ├── Frontend ──► Vercel Production Deployment
                 └── Backend  ──► Render Zero-Downtime Deployment
```

### 4.2 Automated Testing Standards
1. **State Isolation Check:** `scripts/check-state-boundary.mjs` runs on every CI run. If any file outside `src/conversation-state/state-store.js` attempts to import the Redis/state client, the build terminates with exit code 1.
2. **Schema Invariant Unit Tests:**
   * Tests all valid and invalid Gemini tool outputs through Zod parser.
   * Asserts that missing or hallucinated action types are gracefully downgraded to `SPEAK_ONLY`.
   * Asserts that hallucinated selectors are stripped against `site-manifest.json`.
3. **Deterministic Normalizer Fuzzing:**
   * Validates that query variants (`"what tech stack do u use"`, `"What is your tech stack?"`) generate matching canonical keys.
4. **Zero-Downtime Rollouts:** Render executes healthcheck probes on `/healthz` on newly provisioned containers before routing traffic away from the previous instance.
