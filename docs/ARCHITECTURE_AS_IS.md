# Architecture as-is (verified)

**Status:** Verified against repository on 6 Dec 2026.  
**Product:** Awaaz — municipal grievance management on Google Gemini.

## Stack (verified)

| Layer | Implementation |
|-------|----------------|
| UI | Next.js 16 App Router, React 19 (`app/`, `components/`) |
| Runtime | Custom Node server [`server.mjs`](../server.mjs) — Next + WebSocket `/ws/live` |
| Deploy | Cloud Run (asia-south1), single service |
| AI | `@google/genai` (understand, TTS, embeddings), Gemini Live, `@google/adk` agents |
| Data | Firestore (`lib/store.ts`), private GCS media |
| Safety | Model Armor + DLP (`lib/safety.ts`) |
| Auth | HMAC HttpOnly sessions (`lib/session.ts`); roles `citizen` \| `officer` only |
| QA | Vitest, Puppeteer e2e, abuse suite, Workstream 13 `evals/` |

## Roles today

- **Anonymous citizen** — device hash via `X-Citizen-Id`
- **Authenticated citizen** — stable `citizen` hash on session
- **Officer** — including gated demo officer via reviewer pass
- **No** tenantId, supervisor, auditor, or department-scoped AuthZ

## Data flows (file citations)

### A. Voice complaint

Browser `Recorder` → `POST /api/grievance` ([`app/api/grievance/route.ts`](../app/api/grievance/route.ts)) → `intake()` ([`lib/intake.ts`](../lib/intake.ts)) → `screen` → `understand` (audio inline) ([`lib/understand.ts`](../lib/understand.ts)) → `redact` → ticket → `routeTicket` ADK ([`lib/agents.ts`](../lib/agents.ts)) → callback TTS.

### B. Text complaint

Same path; `note` field only; no audio part.

### C. Image complaint

Form `image` → `file()` magic-byte check ([`lib/form.ts`](../lib/form.ts)) → multimodal `understand` with image + optional note.

### D. Combined voice + image

Both parts in one `understand` call; classification includes `photoObservation` / `photoMatchesReport`.

### E. Live conversation

WS upgrade [`server.mjs`](../server.mjs) → Gemini Live → tool calls → `POST /api/live/tool` with `x-internal` → `runTool` ([`lib/livetools.ts`](../lib/livetools.ts)). Officer mutating tools gated by **UI Confirm in WS only** (`NEEDS_CONFIRM`).

### F. Agent tool execution

ADK routing tools in-process during intake; Live tools via HTTP/WS. **Dual registries** (ADK vs Live).

### G. Repair evidence

Officer status → `Resolved` with after photo → `verifyFix` ([`lib/verify.ts`](../lib/verify.ts)). Override recorded. Same before-photo blocked in product actions.

### H. Objection / reopen

Citizen `POST .../object` → `Resolved` → `InProgress`. Auto-close via `settle()` after 48h ([`lib/lifecycle.ts`](../lib/lifecycle.ts)).

## Trust boundaries (as-is)

1. Browser → Cloud Run (HTTPS / WS origin check)
2. Cloud Run → Gemini / Armor / DLP / Firestore / GCS (ADC / runtime SA)
3. WS bridge → local `/api/live/*` (shared `INTERNAL_SECRET`)

## Known architectural gaps (see SECURITY_GAP_ASSESSMENT)

Confirm not enforced inside `runTool`; no tenant isolation; audio MIME trust; binary roles.