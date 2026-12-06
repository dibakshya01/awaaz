# Asset inventory

**System:** Awaaz civic grievance platform (modular monolith).  
**Labels:** `verified` | `implemented` | `needs staging` | `not implemented`

---

## Primary assets

| Asset ID | Description | Storage / location | Owner | Classification | Protection |
|----------|-------------|-------------------|-------|----------------|------------|
| A-01 | Grievance tickets (status, ward, summary) | Firestore `tickets` | Municipality tenant | Official / PII-adjacent | Session + tenant filter + RBAC |
| A-02 | Citizen pseudonymous ID | `citizenHash` on ticket | Platform | Pseudonymous | Hash only; device id not stored raw |
| A-03 | Audio evidence | GCS via `putMedia` | Tenant | Sensitive | Tenant-prefixed path; no public raw audio |
| A-04 | Image evidence (before/after) | GCS | Tenant | Sensitive | Magic-byte validation; sandboxed serve |
| A-05 | Transcripts / notes | Ticket fields | Tenant | Sensitive | Model Armor + DLP redact |
| A-06 | Officer accounts | Firestore accounts | Platform | Credential | scrypt password hashes |
| A-07 | Sessions | HttpOnly cookie | Platform | Auth token | HMAC (`lib/session.ts`) |
| A-08 | Confirm capability tokens | Ephemeral (client/bridge) | Platform | Auth capability | HMAC, TTL 120s |
| A-09 | Audit events | Firestore (audit helper) | Compliance | Official | **implemented** — immutability **not implemented** |
| A-10 | Knowledge base articles | Firestore | Tenant | Official | Officer mutate; public read scoped |
| A-11 | Campaigns / petitions | Firestore | Tenant / public | Mixed | Role checks + screening on public text |
| A-12 | Model usage / cost counters | `lib/meter.ts`, daily slots | Platform | Operational | Budget caps |
| A-13 | `SESSION_SECRET` / `INTERNAL_SECRET` | Env | Platform | Secret | Cloud Run secrets manager **needs staging** config proof |
| A-14 | Gemini / Google API credentials | Env / ADC | Platform | Secret | GCP IAM |
| A-15 | Eval datasets & reports | `evals/datasets/`, `evals/reports/` | Engineering | Internal | No citizen PII in synthetic sets |

---

## Software assets

| Asset ID | Component | Path | Evidence |
|----------|-----------|------|----------|
| S-01 | HTTP API surface | `app/api/**` | **implemented** |
| S-02 | Live WebSocket bridge | `server.mjs` | **implemented** |
| S-03 | Policy engine | `lib/policy/engine.ts` | **verified** tests |
| S-04 | Tool registry | `lib/tools/registry.ts` | **verified** |
| S-05 | Multimodal gateway | `lib/security/gateway.ts` | **implemented** |
| S-06 | Eval harness (WS13) | `evals/**` | **verified** CI Gate 1 |
| S-07 | Abuse suite | `tests/e2e/abuse.mjs` | **needs staging** server |

---

## External dependencies (processing)

| Service | Purpose | Data shared | Contract |
|---------|---------|-------------|----------|
| Google Gemini | Understanding, Live, verify | Audio, images, text | Google Cloud DPA |
| Model Armor / DLP | Screening, redaction | Text | Fail-closed on redact |
| Firestore | Primary DB | Ticket blobs | GCP |
| GCS | Media | Binary media | GCP |
| SMTP (pilot) | Callbacks | Email content | Allowlist |

---

## Tenant isolation asset note

`tenantId` on tickets and session default `pilot` (`lib/tenant.ts`, `DEFAULT_TENANT_ID`).  
**Evidence:** **implemented** in code; multi-tenant penetration **needs staging**.