# Disaster recovery

**Honesty:** DR procedures for GCP are **needs staging** / ops-owned. This doc records **application dependencies** and RPO/RTO **targets**, not drill results.

---

## Tiering

| Tier | Assets | RPO target | RTO target | Evidence |
|------|--------|------------|------------|----------|
| T0 | Secrets (`SESSION_SECRET`, API keys) | 0 | 1h | **needs staging** Secret Manager version |
| T1 | Firestore tickets + accounts | 1h | 4h | GCP PITR **needs staging** enablement proof |
| T2 | GCS media | 24h | 8h | Bucket versioning **needs staging** |
| T3 | Cloud Run service | N/A (redeploy) | 1h | Container from CI artifact |

---

## Failure scenarios

| Scenario | Response | App dependency | Status |
|----------|----------|----------------|--------|
| Region outage | Failover Cloud Run + Firestore multi-region | Single-region deploy assumed | **not implemented** multi-region |
| Data corruption | Restore Firestore backup | Manual | **needs staging** runbook |
| Secret leak | Rotate `SESSION_SECRET`, invalidate sessions | All users re-login | **needs staging** |
| Ransomware on bucket | Restore from immutable backup | GCS | **not implemented** |
| Complete Gemini outage | Read-only mode message | No queue for offline intake | **not implemented** |

---

## Backup responsibilities

| Item | Owner | Automation in repo |
|------|-------|-------------------|
| `evals/reports/` CI artifacts | GitHub Actions | 90d retention platform default |
| Production DB | GCP admin | **not in repo** |
| IaC | — | **not implemented** in this repository |

---

## Recovery verification checklist (target)

1. Deploy last known good image to staging.
2. Run Gate 1 (`npm test`, `npm run typecheck`, eval unit suites).
3. Run `eval:security` against staging `EVAL_BASE`.
4. Spot-check ticket read/write and Live session.

**Evidence label:** checklist **not implemented** as automated DR drill.

---

## Contact / escalation

Operational contacts are outside this repository — **not documented** here (avoid fabricating names).