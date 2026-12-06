# Voice security controls — Awaaz

**Last updated:** 6 December 2026  
**Maps to:** [`VOICE_THREAT_MODEL.md`](../threat-model/VOICE_THREAT_MODEL.md)

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Control matrix

| ID | Control | Threat | Implementation | Status |
|----|---------|--------|----------------|--------|
| VC-01 | Audio magic-byte validation | VT-01 | `audioType()` / `file(..., "audio")` | **verified implemented**; **tested locally** |
| VC-02 | Upload size cap (~5MB audio) | DoS | `lib/form.ts` | **verified implemented** |
| VC-03 | Streaming read cap | DoS | `readBytes` | **verified implemented** |
| VC-04 | Text screen on notes + transcript paths | VT-02 | `screen()` in intake | **verified implemented** |
| VC-05 | PII redaction before persistence | Disclosure | `redact()` | **verified implemented** |
| VC-06 | No tool exec from raw citizen audio | Injection | Tools only via Live/ADK bounded paths | **verified implemented** |
| VC-07 | Policy denies model transitions | Elevation | `policyTransition` | **verified implemented**; **tested locally** |
| VC-08 | Confirm capability tokens | VT-03 | `lib/security/confirm.ts` | **verified implemented**; **tested locally** |
| VC-09 | Internal-only live tool API | Spoofing | `requireInternal` | **verified implemented** |
| VC-10 | Rate limiting live confirm/tool | Abuse | `rateLimit` | **verified implemented** |
| VC-11 | WS origin check | CSRF-like | `server.mjs` | **verified implemented** |
| VC-12 | Tenant scope on list/detail tools | IDOR | `livetools` + `listTickets` | **verified implemented** |
| VC-13 | Audit confirm issue/use/reject | Repudiation | `lib/audit.ts` | **verified implemented** |
| VC-14 | Gateway byte validation (defense in depth) | VT-01 | `validateMediaBytes` | **implemented**; **wired** in intake |

---

## Live WebSocket path

| Step | Control | Status |
|------|---------|--------|
| Upgrade | Origin validation | **verified implemented** |
| Session | Cookie forwarded to internal API | **verified implemented** |
| Tool call | Registered tool + policy | **verified implemented** |
| Mutate | WS confirm → `/api/live/confirm` → token | **verified implemented** |
| Execute | `verifyConfirmToken` | **verified implemented** |

---

## Intake audio path

| Step | Control | Status |
|------|---------|--------|
| Form parse | `readForm` max bytes | **verified implemented** |
| Sniff | Reject mismatched MIME vs bytes | **verified implemented** |
| Understand | Server-side Gemini only | **verified implemented** |
| Store | Tenant media path prefix | **verified implemented** |

---

## Officer voice path

Same Live stack with `role: officer`; additional `requireOfficer` on confirm + tool routes — **verified implemented**.

---

## Configuration dependencies

| Env / config | Control | If missing |
|--------------|---------|------------|
| `SESSION_SECRET` | Session + confirm tokens | Fail closed on confirm |
| `INTERNAL_SECRET` | Live → API | Tool calls rejected |
| `armorTemplate` | Model Armor | `screen` → `unavailable` — **needs staging** policy |
| DLP API | Redaction | `[withheld: redaction unavailable]` |

---

## Monitoring recommendations

| Signal | Source | Status |
|--------|--------|--------|
| `confirm_reject` rate | Audit log | **verified implemented** |
| 415 audio errors | API logs | **needs staging** dashboard |
| Live WS abnormal duration | `server.mjs` logs | **needs staging** |

---

## Gaps (honest)

| Gap | Priority |
|-----|----------|
| Collapse intake onto sole `secureIngress()` | P2 — **partial** (helpers wired; wrapper optional) |
| Automated spoken jailbreak regression in CI | P2 — **needs staging** |
| Voice biometric fraud detection | P3 — **not implemented** |