# Failure mode analysis

Qualitative FMEA for the modular monolith. No MTBF data claimed.

---

## Critical paths

1. Citizen files grievance (`/api/grievance` → `intake`)
2. Officer resolves with photo (`officerTransition` → verify)
3. Live voice tool mutation (WS → confirm → tool)
4. Objection window auto-close (`/api/stats` interval)

---

## Failure modes

| ID | Component | Failure | User impact | Detection | Mitigation | Evidence |
|----|-----------|---------|-------------|-----------|------------|----------|
| FM-01 | Gemini regional | Timeout / 503 | Slow or failed intake | `understand` errors, hedge | Hedge to global after 3.5s | **implemented** |
| FM-02 | Gemini global | Both fail | Cannot classify | 5xx / Need exception | Cached FAQ fallback **partial** | **implemented** partial |
| FM-03 | Model Armor | API down | Text blocked | screen status | Fail closed on blocked | **implemented** |
| FM-04 | DLP redact | Error | Intake blocked | redact sentinel | User retry | **implemented** |
| FM-05 | Firestore | Write fail | Ticket lost | exception | **needs staging** retry policy |
| FM-06 | GCS media | Put fail | Ticket without media | log | Intake may partial succeed | **implemented** |
| FM-07 | `SESSION_SECRET` missing | Confirm broken | Tools fail | 500 confirm unavailable | Ops alert | **implemented** |
| FM-08 | WS bridge | Crash mid-call | Voice drops | `live_socket_error` | Client reconnect | **implemented** |
| FM-09 | Confirm expired | TTL 120s | Tool rejected | 403 | Re-confirm UX | **implemented** |
| FM-10 | Objection cron | `/api/stats` not called | Late auto-close | stale tickets | Hourly interval in `server.mjs` | **implemented** |
| FM-11 | Eval target wrong | Prod hit | Data risk | `assertSafeTarget` | `EVAL_ALLOW_PROD` | **verified** |

---

## Degradation modes

| Mode | Trigger | Behavior | Label |
|------|---------|----------|-------|
| Budget exhausted | `spend()` 429 | User message FULL | **implemented** |
| Demo gated | `gate.gated` | Officer demo blocked without pass | **implemented** |
| Verification blocked | Same image / not_fixed | Resolve blocked unless override | **verified** |

---

## Testing

| FM | Test |
|----|------|
| FM-01 | `eval:resilience` contracts |
| FM-09 | confirm token unit expiry |
| FM-11 | `evals/runners/target.ts` unit behavior |

Full chaos testing — **not implemented**.