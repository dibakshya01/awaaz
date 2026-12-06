# Trust boundaries

**Architecture:** Single Cloud Run service — `server.mjs` (HTTP + `/ws/live`) hosting Next.js App Router APIs.

Evidence: **implemented** in code; end-to-end deployment boundary validation **needs staging**.

---

## Diagram (logical)

```mermaid
flowchart TB
  subgraph untrusted [Untrusted]
    Browser[Citizen / officer browser]
    GeminiCloud[Google Gemini / Live API]
  end

  subgraph dmz [Trust boundary T1 — Edge]
    CR[Cloud Run ingress]
  end

  subgraph app [Trust boundary T2 — Application]
    Next[Next.js API routes]
    Bridge[WS bridge server.mjs]
    Policy[policy/engine + authorize]
    Confirm[confirm tokens]
    Gateway[security/gateway]
  end

  subgraph trusted [Trust boundary T3 — Data & secrets]
    FS[(Firestore)]
    GCS[(GCS media)]
    Secrets[SESSION_SECRET / INTERNAL_SECRET / API keys]
  end

  Browser -->|HTTPS cookies, uploads| CR
  CR --> Next
  Browser -->|WSS /ws/live same origin| Bridge
  Bridge -->|localhost fetch + x-internal| Next
  Bridge --> GeminiCloud
  Next --> Policy
  Next --> Confirm
  Next --> Gateway
  Next --> FS
  Next --> GCS
  Next --> Secrets
```

---

## Boundary definitions

| ID | Boundary | Untrusted side | Trusted side | Controls |
|----|----------|----------------|--------------|----------|
| T1 | Internet → Cloud Run | Public internet | App process | TLS (platform), rate limits, size limits |
| T2 | Browser → app logic | User-controlled JSON, files, WS audio | Server session, policy decisions | Session HMAC, MIME sniffing, Model Armor, meter budgets |
| T2a | Gemini → app | Model text, tool *requests* | Executed tools | Tools only via internal APIs; confirm tokens; policy engine |
| T2b | WS bridge → HTTP APIs | Bridge in same container | Route handlers | `requireInternal`, shared cookies, confirm issuance |
| T3 | App → datastore | Application code | Firestore/GCS | GCP service account (deploy-time); tenant-prefixed media paths |

---

## Data classification at boundaries

| Data | Enters at | Leaves at | Handling |
|------|-----------|-----------|----------|
| Raw audio | `/api/grievance`, Live WS | Stored GCS (tenant path) | Not served raw to public (product rule) |
| Transcripts | Gemini | Redacted before persist | DLP sentinel |
| Citizen hash | Header `x-citizen-id` | Tickets | No email required for anonymous report |
| Officer credentials | `/api/auth` | Session cookie | scrypt hashes |
| Confirm token | `/api/live/confirm` → client/bridge → `/api/live/tool` | One-time capability, 120s TTL | HMAC signed |

---

## Known boundary weaknesses

| Issue | Severity | Evidence | Status |
|-------|----------|----------|--------|
| Host/origin check on WS upgrade | Medium | `server.mjs` same-origin compare | **implemented** — proxy Host misconfig risk |
| Global hedge sends content to global Gemini endpoint | Medium | `lib/understand.ts` | **implemented** — see ADR 003 |
| Per-instance rate limit | Low | `lib/http.ts` | **accepted** — documented |
| Sole `secureIngress` not on all code paths | Medium | intake uses helpers + direct screen/redact | **partial** |

---

## Verification hooks

| Boundary | Test |
|----------|------|
| T1 authZ | `tests/e2e/abuse.mjs` |
| T2a model AuthZ | `tests/security-foundations.test.ts`, `evals/runners/agents.ts` |
| T2b internal | abuse internal 404 cases |
| Confirm | confirm capability token tests |