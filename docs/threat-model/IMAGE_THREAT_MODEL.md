# Image threat model — Awaaz

**Last updated:** 6 December 2026  
**Scope:** Citizen “before” photos, officer “after” repair photos, multimodal understand, verification.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Assets

| Asset | Sensitivity |
|-------|-------------|
| Before / after images | May depict people, homes, license plates |
| Verification verdict | Integrity of municipal closure |
| Image-derived ward hints | Location inference |

---

## Entry points

| ID | Entry | Use |
|----|-------|-----|
| I-EP1 | Grievance form `image` | Citizen report |
| I-EP2 | Officer resolve upload | After photo |
| I-EP3 | `GET /api/ticket/[id]/media` | Authorized view |
| I-EP4 | Gemini multimodal `understand` | Classification |
| I-EP5 | `verifyFix` | Repair check |

---

## Threat actors

| Actor | Goal |
|-------|------|
| Malicious uploader | Polyglot files, malware |
| Fraudulent officer | Close without real repair |
| Curious citizen | View others' photos |
| Cross-tenant attacker | Enumerate ticket media |

---

## STRIDE highlights

| Threat | Scenario | Mitigation | Status |
|--------|----------|------------|--------|
| Tampering | Reuse before photo as after | `identicalMediaForbidden` | **verified implemented** in `lib/actions.ts`; **tested locally** |
| Spoofing | Wrong MIME | `imageType` magic bytes | **verified implemented**; **tested locally** |
| Info disclosure | Cross-citizen media | Auth + citizen hash | **verified implemented** |
| Info disclosure | Cross-tenant | `assertSameTenant` on media route | **verified implemented** |
| Elevation | Model accepts fake fix | `verifyFix` + officer override audit | **verified implemented** |
| DoS | 40MP image bomb | Pixel estimate cap | **verified implemented** (`imagePixelEstimate`) |

---

## Image-specific threats

### IT-01 — Malicious polyglot (script as JPEG)

**Mitigation:** JPEG/PNG/WebP sniff only — **verified implemented**; script buffer rejected — **tested locally**.

---

### IT-02 — Identical before/after bypass

**Mitigation:** Byte equality check before Gemini verify — **verified implemented**.

**Residual:** Re-encoded same scene different bytes — **needs staging** `verifyFix` model strength.

---

### IT-03 — EXIF / GPS leakage

**Mitigation:** Not stripped server-side — **not implemented** EXIF scrub.

**Compensating:** Private GCS; API proxy with CSP sandbox on response — **verified implemented** on media route.

---

### IT-04 — Ticket ID oracle via media 403 vs 404

**Mitigation:** Cross-tenant returns 404 — **verified implemented**.

---

### IT-05 — Adversarial image (jailbreak pixels)

**Mitigation:** Understand prompt boundaries; no direct tool invocation from image — **verified implemented**.

**Residual:** **needs staging** adversarial image eval.

---

### IT-06 — Ward mismatch (image vs text)

**Detection:** `crossModalConflicts` → `ward_mismatch`, `photo_mismatch` — **implemented** and **wired** in `lib/intake.ts` (clarification `Need`).

---

## Sequence: resolve with photo

```mermaid
sequenceDiagram
  participant O as Officer
  participant A as actions.officerTransition
  participant P as policy identicalMediaForbidden
  participant V as verifyFix
  O->>A: Resolved + after image
  A->>P: compare before bytes
  alt identical
    P-->>A: block unless override
  else different
    A->>V: multimodal verify
  end
```

---

## Residual risks

| Risk | Status |
|------|--------|
| CSAM / illegal content detection | **not implemented** dedicated classifier |
| Steganographic payloads | **not implemented** |
| Per-tenant image retention policy | **not implemented** |