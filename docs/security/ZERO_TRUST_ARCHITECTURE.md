# Zero Trust architecture — Awaaz

**Last updated:** 6 December 2026  
**Principle:** Never trust client, model, or network; always verify explicitly before mutate or cross-boundary read.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Trust model summary

| Actor | Trust level | Verification |
|-------|-------------|----------------|
| Browser citizen | Untrusted | Device hash + session; no client `tenantId` |
| Browser officer | Untrusted | Session role + officer gate |
| Gemini / ADK output | **Zero trust** | Policy engine + AuthZ; models cannot transition tickets |
| WS Live bridge | Semi-trusted | `INTERNAL_SECRET` on `/api/live/*` |
| Cloud Run service | Trusted compute | ADC to GCP APIs |

---

## Architecture diagram

```mermaid
flowchart TB
  subgraph Untrusted
    B[Browser PWA]
  end
  subgraph Verify
    S[Session HMAC]
    T[resolveTenant]
    P[policy/engine]
    C[confirm tokens]
    A[authorize assertCan]
    G[gateway secureIngress]
  end
  subgraph TrustedBackend
    API[Next API routes]
    WS[server.mjs Live]
    FS[(Firestore)]
    GCS[(GCS media)]
  end
  B --> S
  B --> API
  B --> WS
  WS -->|internal| API
  API --> T
  API --> P
  API --> C
  API -.->|planned| A
  API -.->|planned| G
  API --> FS
  API --> GCS
```

Solid lines: **verified implemented** on mutate/read paths where cited. Dotted: gradual `assertCan` / sole-`secureIngress` coverage still expanding.

---

## Control catalog

### Identity and session

| Control | Implementation | Status |
|---------|------------------|--------|
| HttpOnly signed session | `lib/session.ts` | **verified implemented** |
| Roles: citizen, officer, supervisor, admin, auditor | `Session.role` | **verified implemented** |
| Server-assigned `tenantId` on session | `lib/accounts.ts`, auth route | **verified implemented** |
| Client cannot set tenant | `resolveTenant` ignores client headers | **verified implemented**; **tested locally** |

### Authorization

| Control | Implementation | Status |
|---------|------------------|--------|
| Central action matrix | `lib/authorize.ts` `assertCan` | **implemented**; **wired** on ticket list; gradual adoption elsewhere |
| Per-route officer checks | `requireOfficer`, citizen hash | **verified implemented** |
| Tenant mismatch → 404 | `assertSameTenant`, authorize | **verified implemented** |
| Audit allow/deny | `lib/audit.ts` | **verified implemented** |

### Policy (deterministic, non-LLM)

| Control | Implementation | Status |
|---------|------------------|--------|
| Ticket transitions | `policyTransition` | **verified implemented**; **tested locally** |
| Tool role matrix | `policyTool` | **verified implemented** |
| Tool registration | `assertRegisteredTool` | **verified implemented** |
| Identical repair photo | `identicalMediaForbidden` | **verified implemented** |

### Human confirmation (capability)

| Control | Implementation | Status |
|---------|------------------|--------|
| Confirm-required tool set | `CONFIRM_REQUIRED` | **verified implemented** |
| HMAC bound token (tool, args, actor, tenant, TTL) | `issueConfirmToken` / `verifyConfirmToken` | **verified implemented**; **tested locally** |
| Issue endpoint | `POST /api/live/confirm` | **verified implemented** |
| Enforce on execute | `/api/live/tool` | **verified implemented** |
| WS UI confirm + token fetch | `server.mjs` | **verified implemented** |
| Audit confirm issue/use/reject | `audit.ts` actions | **verified implemented** |

### Ingress safety

| Control | Implementation | Status |
|---------|------------------|--------|
| Magic-byte audio/image | `lib/form.ts` | **verified implemented**; **tested locally** |
| Size limits | `readBytes`, `file()` | **verified implemented** |
| Model Armor screen | `lib/safety.ts` | **verified implemented** |
| DLP redact fail-closed | `redact()` | **verified implemented** |
| Multimodal gateway | `validateMediaBytes` + `crossModalConflicts` in intake; `secureIngress` helper | **implemented** / partial unify |

### Tool governance

| Control | Implementation | Status |
|---------|------------------|--------|
| Unified metadata registry | `lib/tools/registry.ts` | **verified implemented**; **tested locally** |
| Risk + confirm flags | `ToolMeta` | **verified implemented** |

### Data plane

| Control | Implementation | Status |
|---------|------------------|--------|
| Tenant-prefixed media paths | `mediaPath()` | **verified implemented** |
| List tickets filter | `listTickets(limit, tenantId)` | **verified implemented** |
| Media route tenant check | `media/route.ts` | **verified implemented** |
| CSP on media response | `content-security-policy: default-src 'none'` | **verified implemented** |

---

## Network boundaries

| Boundary | Mechanism | Status |
|----------|-----------|--------|
| Public → API | HTTPS, rate limits (`lib/http.ts`) | **verified implemented** |
| WS origin | Check in `server.mjs` | **verified implemented** |
| Live → API | `requireInternal` | **verified implemented** |

---

## Zero Trust maturity (honest scorecard)

| Pillar | Maturity | Notes |
|--------|----------|-------|
| Verify explicitly | **Medium** | Confirm tokens + policy strong; `assertCan` not universal |
| Least privilege | **Medium** | Tenant scoping on list/media/tools; admin UI **not implemented** |
| Assume breach | **Low–Medium** | Audit to Firestore; no SIEM integration **not implemented** |
| Micro-segmentation | **Low** | Single Cloud Run service |

---

## Roadmap to full zero trust

1. Finish `assertCan` on remaining ticket, media, metrics, knowledge routes — **partial** (list wired)
2. Replace ad-hoc checks with single middleware pattern — **not implemented**
3. Collapse grievance onto sole `secureIngress()` — **partial** (`validateMediaBytes` + conflicts in `intake`)
4. mTLS or workload identity for internal Live → API — **needs staging** design
5. Per-tenant KMS keys for media — **not implemented**

---

## Verification

| Artifact | Status |
|----------|--------|
| `tests/security-foundations.test.ts` | **tested locally** (40 tests total suite) |
| Abuse / adversarial evals | **verified implemented** |

See also: [`MULTI_TENANCY.md`](../architecture/MULTI_TENANCY.md), [`SECURE_AGENT_EXECUTION.md`](SECURE_AGENT_EXECUTION.md).