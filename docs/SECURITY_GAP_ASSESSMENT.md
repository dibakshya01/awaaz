# Security gap assessment

**Method:** Static inspection of repository + prior abuse suite design.  
**Reproduction of exploits against production:** not performed (policy).

## Critical gaps

| ID | Gap | Evidence | Impact |
|----|-----|----------|--------|
| G-01 | Confirm not enforced in `runTool` / HTTP | [`server.mjs`](../server.mjs) `NEEDS_CONFIRM`; [`lib/livetools.ts`](../lib/livetools.ts) has no token check | Compromised internal secret + officer session can mutate without human tap |
| G-02 | No `tenantId` / cross-org isolation | No field on Ticket; global `listTickets` | Any officer sees all municipalities' data in shared SaaS |
| G-03 | Binary roles only | [`lib/session.ts`](../lib/session.ts) | No supervisor/auditor/least privilege |
| G-04 | Audio MIME trust | [`lib/form.ts`](../lib/form.ts) `AUDIO.has(claimed)` | Spoofed audio types possible |
| G-05 | Dual tool registries | Live vs ADK | Inconsistent permission metadata |
| G-06 | WS Host/origin equality | [`server.mjs`](../server.mjs) | Proxy Host header risks if misconfigured |
| G-07 | Per-instance rate limits | documented accepted risk | Bypass via multi-instance |

## Medium gaps

| ID | Gap |
|----|-----|
| G-08 | No immutable audit collection for authz denials |
| G-09 | No server-side identical before/after byte guard before model |
| G-10 | Global Gemini hedge may move citizen content across regions |
| G-11 | CI lacks SAST/container scan on every PR (eval Gate 1 only) |

## Controls that do exist (verified in code)

- Signed HttpOnly sessions; forged cookie rejected (unit + abuse design)
- Image magic-byte validation
- Model Armor + DLP fail-closed redact sentinel
- Lifecycle forbids New→Resolved; officers cannot set Closed directly
- Internal live routes return 404 without secret
- Citizen cannot open leadership dashboard

## Remediation tracking

Addressed in Phases 2–6 of IMPLEMENTATION_ROADMAP; verification in Phase 12.