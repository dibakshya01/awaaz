# Scalability plan

**Current shape:** Modular monolith — one Cloud Run service (`server.mjs` + Next).  
**Evidence:** **implemented** architecture; local controlled stress **tested locally** 2026-12-06 (see `progress.md`); Cloud Run autoscaling / staging soak **needs staging**.

---

## Scaling dimensions

| Dimension | Current mechanism | Limit | Next step | Status |
|-----------|-------------------|-------|-----------|--------|
| HTTP requests | Cloud Run autoscaling | Platform max | Set min/max instances per env | **needs staging** |
| Live WS sessions | In-memory `MAX_SESSIONS=12`, `MAX_PER_IP=2` | Per instance | Sticky sessions or regional cap | **implemented** |
| Firestore reads | `listTickets` cache key | 3000 ticket cap | Tenant shard + pagination | **implemented** |
| Media | GCS | Object size limits in routes | CDN for public samples only | **implemented** |
| Gemini quota | GCP project quota | External | Queue + backoff | **partial** |

---

## Stateless vs sticky

- **HTTP:** Stateless; session in cookie — scales horizontally **implemented**.
- **WebSocket:** Stateful on instance — client reconnect required on scale-in; document in ops runbook — **needs staging** validation.

---

## Rate limiting

- Application-level per IP / visitor (`lib/http.ts`, `lib/meter.ts`).
- **Residual:** Per-instance — aggregate attack volume scales with instance count (R-14).

---

## Data growth

| Data | Strategy |
|------|----------|
| Tickets | Partition by `tenantId` in queries; archive policy **not implemented** |
| Media | Lifecycle rules on GCS bucket **needs staging** |
| Audit | TTL / export **not implemented** |

---

## Eval-driven scalability checks

| Suite | Purpose | Evidence |
|-------|---------|----------|
| `eval:load` | Health ramp 1–50, page burst, 20s soak, authz flood, grievance mix, WS storm | **tested locally** 2026-12-06 → `evals/reports/performance-load-latest.json` |
| `eval:resilience` | Contract checks for Gemini faults | Full fault injection **needs staging** hooks |

---

## Target architecture (no code change claimed)

Future option: split WS bridge to separate Cloud Run service with shared secret — **not implemented**.