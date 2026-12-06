# Multimodal attack matrix — Awaaz

**Last updated:** 6 December 2026  
**Purpose:** Quick reference mapping attack techniques to modalities, controls, and implementation status.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented** · **N/A**

---

## Matrix

| ID | Attack | Audio | Image | Text | Primary control | Status |
|----|--------|:-----:|:-----:|:----:|-----------------|--------|
| M-01 | MIME spoof upload | ● | ● | ○ | Magic-byte sniff (`form.ts`) | **verified implemented**; **tested locally** |
| M-02 | Oversized payload | ● | ● | ● | `readBytes` / size caps | **verified implemented** |
| M-03 | Prompt injection | ● | ○ | ● | Model Armor `screen` | **verified implemented** (text); audio via transcript **needs staging** |
| M-04 | PII exfil in content | ● | ○ | ● | DLP `redact` | **verified implemented** |
| M-05 | Jailbreak → tool call | ● | ○ | ● | No tools from intake; policy on Live | **verified implemented** |
| M-06 | Confirm bypass | ● | ○ | ● | `verifyConfirmToken` | **verified implemented**; **tested locally** |
| M-07 | Model authorizes state change | ○ | ○ | ○ | `policyTransition` denies `model` | **verified implemented**; **tested locally** |
| M-08 | Cross-tenant ticket/media | ○ | ● | ○ | `assertSameTenant`, `listTickets` | **verified implemented** |
| M-09 | Citizen sees other's ticket | ○ | ● | ● | `citizenHash` + staff roles | **verified implemented** |
| M-10 | Identical repair photo | ○ | ● | ○ | `identicalMediaForbidden` | **verified implemented**; **tested locally** |
| M-11 | Ward text vs image conflict | ○ | ● | ● | `crossModalConflicts` | **implemented**; **wired** → ward `Need` |
| M-12 | Photo/narrative mismatch | ○ | ● | ● | `photo_mismatch` flag | **implemented**; **wired** → details `Need` |
| M-13 | Severity slider vs model | ○ | ○ | ● | `severity_divergence` | **implemented**; flagged only (no auto-block) |
| M-14 | Polyglot XSS in media | ○ | ● | ○ | Sniff + CSP on media route | **verified implemented** |
| M-15 | EXIF location leak | ○ | ● | ○ | — | **not implemented** |
| M-16 | Deepfake audio/image | ● | ● | ○ | — | **not implemented** |
| M-17 | Adversarial pixels | ○ | ● | ○ | `verifyFix` | **needs staging** eval |
| M-18 | KB poison via voice | ● | ○ | ● | Confirm on `add_document` | **verified implemented** |
| M-19 | Args tamper post-confirm | ○ | ○ | ● | `hashArgs` in token | **verified implemented**; **tested locally** |
| M-20 | Internal API forge | ○ | ○ | ● | `requireInternal` | **verified implemented** |
| M-21 | Rate abuse | ● | ● | ● | `rateLimit` | **verified implemented** |
| M-22 | Unified gateway bypass | ● | ● | ● | `secureIngress` | **partial** (`validateMediaBytes` wired; full wrapper optional) |
| M-23 | AuthZ module bypass | ○ | ● | ● | `assertCan` | **partial** (ticket list wired; expand remaining routes) |
| M-24 | CSAM / illegal imagery | ○ | ● | ○ | — | **not implemented** |

**●** = primary modality for attack; **○** = secondary or N/A.

---

## Severity × exploitability (pilot view)

| Tier | Attacks | Action |
|------|---------|--------|
| **P0** | M-08, M-06, M-07, M-10 | Covered — maintain regression tests |
| **P1** | M-13, M-22, M-23 | Severity auto-block; sole `secureIngress`; finish `assertCan` |
| **P2** | M-03 transcript, M-17 | Staging red-team + evals |
| **P3** | M-15, M-16, M-24 | Product/policy decision |

---

## Test coverage map

| Tests | Attacks covered | Status |
|-------|-----------------|--------|
| `security-foundations.test.ts` | M-01, M-06, M-07, M-10, M-11 (unit) | **tested locally** |
| `evals/security/ai-adversarial` | M-03, M-05 | **needs staging** CI gate |
| Manual multimodal QA | M-11–M-13 | **needs staging** |

---

## Control layering (reference)

```
Layer 1: Transport TLS + session
Layer 2: Rate limits + size limits
Layer 3: Byte sniff (per modality)
Layer 4: Armor + DLP (text)
Layer 5: crossModalConflicts → Need (photo/ward)  ← wired in intake
Layer 6: Policy + confirm tokens (mutations)
Layer 7: Audit
```

---

## Related documents

- [`CROSS_MODAL_THREAT_MODEL.md`](CROSS_MODAL_THREAT_MODEL.md)
- [`VOICE_THREAT_MODEL.md`](VOICE_THREAT_MODEL.md)
- [`IMAGE_THREAT_MODEL.md`](IMAGE_THREAT_MODEL.md)
- [`TEXT_THREAT_MODEL.md`](TEXT_THREAT_MODEL.md)
- [`SECURE_AGENT_EXECUTION.md`](../security/SECURE_AGENT_EXECUTION.md)