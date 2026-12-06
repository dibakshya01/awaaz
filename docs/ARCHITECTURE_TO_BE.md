# Architecture to-be

**Status:** Target design for production-shaped modular monolith. Implementation proceeds phase-by-phase.

## Principle

> Intelligence is probabilistic. Authority is deterministic. Identity is verified. Access is authorized. Evidence is traceable. Execution is auditable.

## Logical pipeline

```
Citizen channels (voice / text / image)
    → API + identity boundary (session, tenantId server-derived)
    → Multimodal security gateway (validate → screen → redact → provenance)
    → Gemini intelligence (classify / live / verify recommend)
    → ADK orchestration (recommend only)
    → Deterministic policy engine
    → Authorized tool execution (registry + Confirm capability)
    → Human approval when required
    → Ticket workflow (versioned transitions)
    → Evidence verification (human GT for physical truth)
    → Citizen notification
    → Audit + observability + cost telemetry
```

## Modules to land

| Module | Path | Responsibility |
|--------|------|----------------|
| Tenant | `lib/tenant.ts` | Server-side tenant resolution |
| Authorize | `lib/authorize.ts` | RBAC + resource checks |
| Gateway | `lib/security/gateway.ts` | Multimodal ingress |
| Confirm | `lib/security/confirm.ts` | Capability tokens for mutating tools |
| Registry | `lib/tools/registry.ts` | Unified Live + ADK tool metadata |
| Policy | `lib/policy/engine.ts` | Transition/tool allow-deny |
| Audit | `lib/audit.ts` | Immutable authz/transition events |

## Tenancy

- Default tenant `pilot` for existing single-city demo data.
- Every ticket/campaign/KB/metric/media key carries `tenantId`.
- Client-supplied tenant IDs are ignored.

## Roles (v1)

`citizen | officer | supervisor | admin | auditor` with optional `department` and `wards[]` on session. Existing officers map to `officer`.

## Non-goals (this cut)

GKE, Kafka, Redis, per-municipality separate stacks, voice-as-authentication, compliance certification claims.