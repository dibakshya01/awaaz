# ADR 002: Confirm capability tokens for mutating tools

**Status:** Accepted  
**Date:** 2025-12-06  
**Evidence:** **verified** unit tests + HTTP enforcement

---

## Context

Voice and Live UI ask the human to confirm destructive actions. UI-only confirm is insufficient if an attacker can call tool endpoints directly with the internal bridge secret.

Gap G-01 in security assessment described missing server-side confirm — addressed.

---

## Decision

1. Define `CONFIRM_REQUIRED` tools: `move_ticket`, `start_campaign`, `object_to_closure`, `add_document`, `update_document` (`lib/security/confirm.ts`).
2. Issue HMAC token binding `tool`, `argsHash`, `actor`, `tenantId`, `exp` (120s), `nonce`.
3. `/api/live/confirm` issues token after policy checks (`app/api/live/confirm/route.ts`).
4. `/api/live/tool` calls `verifyConfirmToken` before `runTool` (`app/api/live/tool/route.ts`).
5. `server.mjs` WS bridge: after UI `ask()`, fetch token via internal confirm API then pass to tool API.

---

## Consequences

**Positive**

- Args tamper between confirm and execute fails (`argsHash` mismatch).
- Actor and tenant binding reduces replay across users.

**Negative**

- Token valid for 120s — window replay if attacker captures token.
- Requires `SESSION_SECRET` or `INTERNAL_SECRET` — misconfiguration blocks tools.

---

## Alternatives

| Option | Rejected because |
|--------|------------------|
| UI-only confirm | Bypass via HTTP |
| Per-tool password | UX friction |

---

## Verification

| Test | Label |
|------|-------|
| `tests/security-foundations.test.ts` confirm suite | **verified** |
| Audit `confirm_issue`, `confirm_use`, `confirm_reject` | **implemented** |