# Cost model

**Honesty:** No production spend figures are stated here. This document defines **budget mechanics** and eval cost hooks only.

---

## Runtime budgets (implemented)

| Budget key | Visitor daily cap (demo) | Code | Evidence |
|------------|--------------------------|------|----------|
| `report` | 4 | `lib/meter.ts` `PER_VISITOR` | **implemented** |
| `live` | 2 | same | **implemented** |
| `campaign` | 4 | same | **implemented** |
| `officer` | 2 | same | **implemented** |
| `speech` | 12 | same | **implemented** |
| `mail` | 2 | same | **implemented** |

Reviewer pass (`hasPass`) uses separate daily slots via `takeDailySlot` — **implemented**.

Refunds: limited `refund()` to avoid free loops — **implemented**.

---

## Model unit economics (eval layer)

| Metric | Source | Use | Evidence |
|--------|--------|-----|----------|
| Wall clock per suite | `evals/reports/*.json` `metrics.wallMs` | CI regression | **verified** |
| Cost estimators | `evals/metrics/cost.ts` | Scorecard dimension | **implemented** — requires suite run |
| Retrieval / classification metrics | `evals/metrics/*` | Quality vs cost tradeoffs | **implemented** |

**Label:** Dollar estimates in scorecard are **targets / formulas**, not invoiced GCP bills — **needs staging** billing export reconciliation.

---

## Cost drivers

1. **Multimodal understand** — one audio (+ optional image) hop (`lib/understand.ts`).
2. **Live sessions** — bidirectional audio; capped concurrent sessions (`MAX_SESSIONS` in `server.mjs`).
3. **Repair verify** — image comparison on resolve (`lib/verify.ts`).
4. **ADK routing** — agent steps on intake (`lib/agents.ts`).

Hedge duplicate call (after `HEDGE_MS`) can add **second** Gemini request — cost multiplier under slow regional latency (**implemented** behavior).

---

## Gate linkage

Release Gate 6 / Gate F — cost budget not exceeded when performance suite run. No numeric budget enforced in CI without configured thresholds — **needs staging** policy.

---

## Operational recommendations (not implemented)

- Per-tenant quota tables in Firestore.
- Alert on daily slot exhaustion rate.
- BigQuery export of `recordCall` — **not implemented**.