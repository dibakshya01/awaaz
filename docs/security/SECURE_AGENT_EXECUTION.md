# Secure agent execution — Awaaz

**Last updated:** 6 December 2026  
**Scope:** Gemini Live tools, ADK routing agents, and HTTP tool execution paths.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Principle

> **LLM output recommends; deterministic policy and human confirmation authorize.**

Citations: `lib/authorize.ts`, `lib/policy/engine.ts`, `lib/security/confirm.ts`, `lib/tools/registry.ts`.

---

## Execution surfaces

| Surface | Runtime | Entry |
|---------|---------|-------|
| **Live** | `server.mjs` WS → Gemini Live | Tool calls → `/api/live/tool` |
| **ADK** | In-process during `intake()` | `routeTicket` agents |
| **Web actions** | `lib/actions.ts` | Officer APIs |

---

## Secure execution stack (Live)

```mermaid
flowchart TD
  L[Live model proposes tool] --> R[assertRegisteredTool]
  R --> P[policyTool role]
  P --> Q{CONFIRM_REQUIRED?}
  Q -->|yes| W[WS UI Confirm]
  W --> I[POST /api/live/confirm]
  I --> T[issueConfirmToken]
  Q -->|no| E[POST /api/live/tool]
  T --> E
  E --> V[verifyConfirmToken]
  V --> RT[runTool tenantId scoped]
  RT --> AU[audit tool / confirm]
```

All solid steps **verified implemented** except registry does not itself execute — metadata only.

---

## Control 1 — Tool registry

| Property | Purpose | Status |
|----------|---------|--------|
| `TOOL_REGISTRY` | Known tools, risk, confirm flag | **verified implemented** |
| `assertRegisteredTool` | Reject unknown names | **verified implemented** |
| ADK vs Live metadata | Unified view | **verified implemented** |

**tested locally:** `move_ticket` requires confirm.

---

## Control 2 — Policy engine

| Rule | Status |
|------|--------|
| Citizens cannot call officer-only mutators | **verified implemented** `policyTool` |
| Models cannot transition tickets | **verified implemented** `policyTransition` |
| Officers cannot set `Closed` manually | **verified implemented** |
| Illegal lifecycle edges rejected | **verified implemented** `canTransition` |

---

## Control 3 — Confirm capability tokens

| Property | Status |
|----------|--------|
| Binds tool, args hash, actor, tenant | **verified implemented**; **tested locally** |
| 120s TTL | **verified implemented** |
| HMAC with session secret | **verified implemented** |
| UI alone insufficient | Enforced on HTTP route — **verified implemented** |

**WS path:** `server.mjs` fetches token after user confirms — **verified implemented**.

---

## Control 4 — Tenancy

| Check | Status |
|-------|--------|
| `runTool(..., { tenantId })` | **verified implemented** |
| Ticket fetch 404 other tenant | **verified implemented** |
| Confirm token tenant match | **verified implemented** |

---

## Control 5 — Internal bridge

| Check | Status |
|-------|--------|
| `requireInternal` on `/api/live/tool` and confirm | **verified implemented** |
| Shared secret between WS server and API | **verified implemented** |

---

## Control 6 — Audit

| Event | When | Status |
|-------|------|--------|
| `confirm_issue` | Token minted | **verified implemented** |
| `confirm_use` / `confirm_reject` | Tool execute | **verified implemented** |
| `ticket_transition` | State change | **verified implemented** |
| `tool_exec` | — | **not implemented** consistently on all tools |

---

## ADK agents (intake)

| Behavior | Status |
|----------|--------|
| Routing recommendations only | **verified implemented** |
| No direct `move_ticket` from ADK without officer | ADK tools are recommend-* pattern — **verified implemented** in registry |
| Emergency escalate | High risk, no confirm in ADK set — **verified implemented** |

**Gap:** ADK tool timeouts in metadata — **verified implemented** in registry; enforcement **needs staging**.

---

## What models may do vs may not

| Allowed | Forbidden |
|---------|-----------|
| Classify, summarize, draft callback text | Authorize ticket transition (`actor: model`) |
| Propose tool calls on Live | Execute mutating tools without confirm path |
| Recommend department/SLA | Bypass tenant filter |
| Verify repair (advisory verdict) | Override `identicalMediaForbidden` without officer path |

---

## Gaps (honest)

| Gap | Risk | Status |
|-----|------|--------|
| `assertCan` not on all routes | IDOR on unmigrated APIs | **partial** (ticket list wired) |
| `runTool` defense-in-depth without HTTP layer | If internal secret leaked | **needs staging** network policy |
| Tool execution audit completeness | Forensics | **partial** |
| Central gateway before agents | Inconsistent ingress | helpers **wired**; sole `secureIngress` **partial** |
| Supervisor read-only role enforcement | Privilege creep | **needs staging** |

---

## Verification checklist

| Check | Command / artifact | Status |
|-------|-------------------|--------|
| Policy regression | `npm test` | **tested locally** (40 tests) |
| Confirm binding | `security-foundations.test.ts` | **tested locally** |
| Adversarial routing | `evals/security/ai-adversarial` | **needs staging** |
| Live e2e confirm | Manual WS test | **needs staging** |

---

## Hardening roadmap

1. Middleware: registry → policy → authz → confirm → execute — **not implemented**
2. Structured tool args schema validation (per tool) — **not implemented**
3. Idempotency keys for mutators — **partial** (metadata flags only)
4. Separate service account for Live bridge with minimal IAM — **needs staging**

---

## Related

- [`ZERO_TRUST_ARCHITECTURE.md`](ZERO_TRUST_ARCHITECTURE.md)
- [`VOICE_SECURITY_CONTROLS.md`](VOICE_SECURITY_CONTROLS.md)
- [`MULTIMODAL_ATTACK_MATRIX.md`](../threat-model/MULTIMODAL_ATTACK_MATRIX.md)