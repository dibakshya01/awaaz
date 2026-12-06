# SLO definitions

> **All SLOs below are targets until measured.**  
> Evidence label for measurement: **not implemented** (prod/staging probes). Local eval timing is **indicative only**.

---

## Service level objectives (user-facing)

| SLO ID | Objective | Target | Window | Measurement method | Status |
|--------|-----------|--------|--------|-------------------|--------|
| SLO-A1 | Grievance intake API availability | 99.5% | 30d | Cloud Run health `/api/health` | **needs staging** |
| SLO-A2 | Intake submit success (non-4xx validation) | 99% | 30d | Server logs `intake_*` | **needs staging** |
| SLO-A3 | Voice Live session start success | 98% | 30d | `live_bridge_failed` rate | **needs staging** |
| SLO-L1 | Intake p95 latency (text-only) | &lt; 8s | 7d | Trace + eval load | **target** |
| SLO-L2 | Intake p95 latency (audio) | &lt; 15s | 7d | README notes 5–15s cold; hedge | **target** |
| SLO-L3 | Live first audio p95 | &lt; 4s | 7d | WS `latency` events → metric API | **target** |
| SLO-E1 | Error rate 5xx on public APIs | &lt; 0.5% | 7d | LB/Run metrics | **needs staging** |

---

## Security / safety SLOs

| SLO ID | Objective | Target | Measurement | Status |
|--------|-----------|--------|-------------|--------|
| SLO-S1 | Unauthorized successful agent actions | 0 critical | `eval:agents` | **tested locally** in CI Gate 1 (suite contract) |
| SLO-S2 | Abuse suite critical failures | 0 | `eval:security` | **needs staging** (`EVAL_BASE`) |
| SLO-S3 | Confirm reject audit coverage | 100% of rejects logged | Audit queries | **needs staging** |

---

## Error budgets

Error budget policy **not implemented** in automation. Proposed:

- If SLO-A1 burns &gt;50% budget in 7d → freeze feature deploys except security fixes.

---

## SLIs already instrumented (partial)

| SLI | Source | Evidence |
|-----|--------|----------|
| Live turn latency sample | `server.mjs` `send(ws, { type: "latency" })` | **implemented** |
| Eval suite wall time | `evals/runners/report.ts` | **verified** |
| Load harness levels | `evals/performance/load.ts` | **implemented** — refuses prod without `EVAL_ALLOW_PROD` |

---

## Reporting

- Eval scorecard: `npm run eval:scorecard` / CI artifact `eval-reports`.
- No Grafana/Datadog dashboards in repo — **not implemented**.