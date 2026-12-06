# User journeys — Awaaz

**Last updated:** 6 December 2026  
**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Journey map overview

```mermaid
flowchart LR
  subgraph Citizen
    R[Report] --> I[Intake]
    T[Talk Live] --> LT[Live tools]
    P[Pulse] --> S[Support / Object]
  end
  subgraph City
    Q[Queue] --> TR[Transition + verify]
    V[Voice ops] --> LT
  end
  I --> Q
  TR --> CB[Callback TTS]
```

---

## J1 — Voice or text report (resident)

| Step | Actor | System behavior | Evidence |
|------|-------|-----------------|----------|
| 1 | Resident | Opens `/report`, grants mic optional | **verified implemented** |
| 2 | Resident | Sets ward, severity, optional photo | Form + `file()` sniff | **verified implemented** (`lib/form.ts`); **tested locally** |
| 3 | System | Screen note text (Model Armor) | `screen()` in intake | **verified implemented**; Armor **needs staging** if template unset |
| 4 | System | Understand (audio and/or image) | `understand()` | **verified implemented** |
| 5 | System | Redact PII | `redact()` | **verified implemented** |
| 6 | System | Create ticket, route agents | `intake()` + ADK | **verified implemented** |
| 7 | Resident | Hear acknowledgement | TTS callback | **verified implemented** |
| Guard | Resident | Missing ward → Need 422, no ticket | `Need` class | **verified implemented** |

**Ingress:** `validateMediaBytes` + `crossModalConflicts` are **wired** in `lib/intake.ts` (photo/ward mismatches → clarification `Need`). Full `secureIngress()` wrapper is **implemented** but intake still calls `screen`/`redact` directly alongside those helpers — partial unification.

---

## J2 — Live help (resident)

| Step | Behavior | Evidence |
|------|----------|----------|
| Connect WS | `server.mjs` `/ws/live` | **verified implemented** |
| Tool read | `my_reports`, FAQ tools | Tenant filter on `listTickets` — **verified implemented** |
| Tool mutate | e.g. `file_report` | Policy + registry | **verified implemented** (`policyTool`, `assertRegisteredTool`) |
| Confirm path | UI confirm → `/api/live/confirm` → token on tool POST | **verified implemented**; **tested locally** (confirm tests) |

---

## J3 — Ward pulse support

| Step | Behavior | Evidence |
|------|----------|----------|
| List clusters | Ward-scoped tickets | **verified implemented** |
| Me too | Cluster support | **verified implemented** |
| Object to closure | Confirm-required tool | **verified implemented** (`CONFIRM_REQUIRED`) |

---

## J4 — Officer queue → resolve with photo

| Step | Behavior | Evidence |
|------|----------|----------|
| View queue | Priority sort | **verified implemented** |
| Move state | `officerTransition` | `assertPolicyTransition` — **verified implemented**; **tested locally** |
| Resolve + after photo | `verifyFix` + identical-byte block | **verified implemented** in `lib/actions.ts` |
| Override | Officer override flag on verification | **verified implemented** |
| Audit | `ticket_transition` event | **verified implemented** (`lib/audit.ts`) |

**Tenant isolation:** Media fetch checks `assertSameTenant` — **verified implemented** (`app/api/ticket/[id]/media/route.ts`).

---

## J5 — Officer Live voice command

| Step | Behavior | Evidence |
|------|----------|----------|
| WS tool call | `move_ticket`, etc. | **verified implemented** |
| Human Confirm | WS `confirm` message | **verified implemented** (`server.mjs`) |
| Token issue | Internal POST confirm | **verified implemented** |
| Execute | `verifyConfirmToken` on `/api/live/tool` | **verified implemented** |

---

## J6 — Objection window → auto-close

| Step | Behavior | Evidence |
|------|----------|----------|
| Resolved sets `objectUntil` | 48h window | **verified implemented** (`lib/lifecycle.ts`) |
| Citizen object | Reopen In progress | **verified implemented** |
| Auto Closed | `settle()` | **verified implemented** |
| Policy | Officers cannot set Closed directly | **verified implemented**; **tested locally** |

---

## J7 — Knowledge and campaigns (officer)

| Step | Behavior | Evidence |
|------|----------|----------|
| Add/update document | Confirm-required | **verified implemented** |
| Start campaign | Confirm-required | **verified implemented** |

---

## J8 — Accessibility preferences (cross-cutting)

| Step | Behavior | Evidence |
|------|----------|----------|
| Open A11y control in shell | Every page | **verified implemented** (`Shell.tsx` + `A11yPrefs.tsx`) |
| Persist prefs | `localStorage` key `awaaz_a11y` | **verified implemented** |
| Apply globally | `html[data-a11y-*]` CSS | **verified implemented** (`app/globals.css`) |

**WCAG conformance journey:** Documented in [`ACCESSIBILITY_TEST_PLAN.md`](../accessibility/ACCESSIBILITY_TEST_PLAN.md) — **needs staging** for assistive-tech sign-off.

---

## Journey failure modes (designed)

| Failure | User-visible outcome | Control |
|---------|----------------------|---------|
| Jailbreak text | 422 cannot accept | `screen` blocked |
| Wrong audio bytes | 415 unsupported | `audioType` |
| Cross-tenant ticket ID | 404 not found | `assertSameTenant` |
| Tool without confirm token | 403 confirmation required | `verifyConfirmToken` |
| Model tries transition | Denied in policy engine | `policyTransition` |

---

## Staging checklist before production pilot

1. Expand `assertCan` beyond ticket list (`app/api/tickets/route.ts`) to remaining media/status/knowledge routes — **partial** (**implemented** on list; elsewhere still `requireOfficer` + tenant checks).
2. Collapse intake onto a single `secureIngress()` call — **partial** (`validateMediaBytes` + conflicts **wired**; wrapper not sole entry).
3. `crossModalConflicts` → clarification `Need` — **implemented** / **tested locally** (unit + intake path).
4. Run `npm run eval:a11y` against staging URL — **needs staging**.
5. Multi-tenant onboarding runbook — see [`TENANT_ONBOARDING.md`](../architecture/TENANT_ONBOARDING.md).