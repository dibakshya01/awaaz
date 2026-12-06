# AI telemetry

**Principle:** Observe model behavior without logging raw citizen content by default.  
**Status:** Partial instrumentation — **implemented** in code; centralized dashboard **not implemented**.

---

## Event sources

| Source | Signal | Location | Fields (typical) | Evidence |
|--------|--------|----------|------------------|----------|
| Live voice session | Turn latency, usage metadata | `server.mjs` → `/api/live/metric` | `session`, `latencyMs`, `durationMs`, `usage` | **implemented** |
| Intake pipeline | Understand timing, guard status | `lib/intake.ts` emit events | `ms`, `guard`, `redactions` | **implemented** |
| Gemini calls | Record helper | `lib/gemini.ts` `recordCall` | model id, latency (where wired) | **implemented** |
| Policy / authz | Audit trail | `lib/audit.ts` | `action`, `tenantId`, `ok`, `detail` | **implemented** |
| Confirm flow | Issue / use / reject | `app/api/live/confirm`, `app/api/live/tool` | tool name, actor | **verified** |
| Eval harness | Suite reports JSON | `evals/reports/` | scenario verdicts, wallMs | **verified** Gate 1 artifacts |

---

## What we do **not** claim

- No production percentile latency numbers (p50/p95) — **needs staging**.
- No token-cost dollars per ticket in prod — see [COST_MODEL.md](./COST_MODEL.md).
- No fabricated `unauthorizedSuccessfulActionRate`; only from executed `eval:agents` reports.

---

## Recommended log schema (target)

Until Cloud Logging dashboards exist, structure console/audit fields as:

```json
{
  "component": "intake|live|agents|policy",
  "tenantId": "pilot",
  "ticketId": "AW-…",
  "model": "gemini-…",
  "latencyMs": 0,
  "outcome": "ok|blocked|error",
  "guard": { "armor": "pass|blocked|skipped", "redactions": 0 }
}
```

**Evidence label:** **not implemented** as enforced schema — advisory only.

---

## Privacy

- Prefer hashes and ticket IDs over transcript bodies in logs.
- DLP redact failure blocks persist path (product rule in README).

---

## Verification

| Check | Command / artifact | Label |
|-------|-------------------|-------|
| Unit + security telemetry-related | `npm test` | **tested locally** (40 pass) |
| Live metric internal guard | abuse internal metric 404 | **implemented** |
| Scorecard aggregates eval metrics | `npm run eval:scorecard` | **verified** in CI Gate 1 |