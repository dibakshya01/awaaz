# Image security controls — Awaaz

**Last updated:** 6 December 2026  
**Maps to:** [`IMAGE_THREAT_MODEL.md`](../threat-model/IMAGE_THREAT_MODEL.md)

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Control matrix

| ID | Control | Threat | Implementation | Status |
|----|---------|--------|----------------|--------|
| IC-01 | JPEG/PNG/WebP magic bytes | IT-01 | `imageType()` | **verified implemented**; **tested locally** |
| IC-02 | Max file size (~6MB) | DoS | `file()` image branch | **verified implemented** |
| IC-03 | Max pixel estimate (40M) | DoS | `imagePixelEstimate` | **verified implemented** |
| IC-04 | Private object storage | Disclosure | GCS via `putMedia` | **verified implemented** |
| IC-05 | Media served through API | Direct URL leak | `media/route.ts` | **verified implemented** |
| IC-06 | CSP sandbox on media response | XSS if served inline | `default-src 'none'; sandbox` | **verified implemented** |
| IC-07 | `X-Content-Type-Options: nosniff` | MIME sniff | media route headers | **verified implemented** |
| IC-08 | Tenant path prefix | Cross-tenant | `mediaPath(tenantId, ...)` | **verified implemented** |
| IC-09 | Tenant assert on read | IT-04 | `assertSameTenant` | **verified implemented** |
| IC-10 | Identical before/after deny | IT-02 | `identicalMediaForbidden` | **verified implemented**; **tested locally** |
| IC-11 | Gemini repair verification | Fraud | `verifyFix` | **verified implemented** |
| IC-12 | Officer override flag | Accountability | `verification.officerOverride` | **verified implemented** |
| IC-13 | Audit media access | Repudiation | `media_access` audit | **verified implemented** |
| IC-14 | Gateway image byte check | IT-01 | `validateMediaBytes` | **implemented**; **wired** in intake |
| IC-15 | Cross-modal conflict flags | IT-06 | `crossModalConflicts` | **implemented**; **wired** → `Need` |

---

## Upload pipeline (citizen)

1. `readForm` byte limit — **verified implemented**
2. `file(form, "image", "image")` sniff + size — **verified implemented**
3. `putMedia(mediaPath(tenantId, ...))` — **verified implemented**
4. Multimodal understand — **verified implemented**

---

## Officer after-photo pipeline

1. Same sniff/size as citizen uploads — **verified implemented** (shared form helpers on API routes)
2. Load before image from storage — **verified implemented**
3. `identicalMediaForbidden` — **verified implemented**
4. `verifyFix` or block / override — **verified implemented**

---

## Authorization

| Action | Check | Status |
|--------|-------|--------|
| Officer read any ticket media in tenant | Staff session | **verified implemented** |
| Citizen read own ticket | `citizenHash` match | **verified implemented** on ticket APIs |
| Central `assertCan("ticket.media")` | — | **partial** (module ready; media route uses tenant + officer today) |

---

## Hardening backlog

| Item | Priority | Status |
|------|----------|--------|
| Strip EXIF on ingest | P2 | **not implemented** |
| Severity auto-block from `severity_divergence` | P2 | **not implemented** (flag only) |
| Image malware scan (ClamAV / Cloud SCC) | P3 | **not implemented** |
| Per-tenant retention lifecycle | P2 | **not implemented** |

---

## Verification

| Test | Status |
|------|--------|
| `imageType` rejects script | **tested locally** |
| `identicalMediaForbidden` | **tested locally** |
| E2E verify repair | **needs staging** |