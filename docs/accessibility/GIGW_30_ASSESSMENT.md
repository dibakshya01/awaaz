# GIGW 3.0 applicability assessment — Awaaz

**Last updated:** 6 December 2026  
**Context:** Guidelines for Indian Government Websites (GIGW) 3.0 alignment for municipal SaaS deployments.

**Disclaimer:** This is a **readiness assessment**, not a GIGW certification. Municipal clients may require MeitY/STQC processes beyond this repository.

**Legend:** **verified implemented** · **needs staging** · **not implemented**

---

## Applicability

| Factor | Assessment |
|--------|------------|
| Deployed for Indian government body | **needs staging** (pilot municipalities) |
| Public information vs authenticated ops | Marketing pages public; control room authenticated |
| Hindi/regional language | **verified implemented** (i18n + multilingual intake) |

---

## GIGW theme mapping (high level)

### 1. Institutional identity

| Requirement | Status | Notes |
|-------------|--------|-------|
| Government branding on pilot | **needs staging** | Per-tenant config **not implemented** in code |
| Contact / helpdesk | **partial** | Marketing content; per-tenant **needs staging** |
| Copyright / policy pages | **needs staging** | |

### 2. Content quality and language

| Requirement | Status | Notes |
|-------------|--------|-------|
| Multilingual | **verified implemented** | en / hi / bn surfaces |
| Simple language citizen flows | **verified implemented** | Product copy |
| Date/time Indian conventions | **needs staging** audit | |

### 3. Accessibility (cross-reference)

| Requirement | Status | Notes |
|-------------|--------|-------|
| WCAG-aligned web access | **partial** | See [`WCAG_22_AA_ASSESSMENT.md`](WCAG_22_AA_ASSESSMENT.md) |
| User controls (contrast, text size) | **verified implemented** | `A11yPrefs` |

### 4. Security and privacy

| Requirement | Status | Notes |
|-------------|--------|-------|
| HTTPS | **verified implemented** (production `Secure` cookie) |
| PII handling | **verified implemented** | DLP redaction |
| Audit trail for officer actions | **verified implemented** | `lib/audit.ts` |
| Session security | **verified implemented** | HttpOnly HMAC session |

### 5. Openness and interoperability

| Requirement | Status | Notes |
|-------------|--------|-------|
| Open standards (HTML, HTTPS) | **verified implemented** |
| Data export for RTI-style requests | **not implemented** | Manual Firestore export |
| APIs documented for integration | **partial** | Internal eval docs |

### 6. Performance and hosting

| Requirement | Status | Notes |
|-------------|--------|-------|
| Hosting in India region | **verified implemented** | asia-south1 per product docs |
| Performance budgets | **partial** | `evals/performance/load.ts` exists — **needs staging** gate |

### 7. Citizen engagement

| Requirement | Status | Notes |
|-------------|--------|-------|
| Grievance redressal workflow | **verified implemented** | Core product |
| Feedback / objection window | **verified implemented** | 48h objection |
| Status tracking | **verified implemented** | Pulse + Live |

---

## GIGW checkpoints vs Awaaz controls

```mermaid
flowchart TB
  subgraph CitizenTrust
    A11y[A11y prefs]
    Lang[i18n]
    Voice[Voice + text parity]
  end
  subgraph GovTrust
    Audit[Audit log]
    Tenant[Tenant isolation]
    Verify[Photo verification]
  end
  A11y --> GIGW[GIGW 3.0 readiness]
  Lang --> GIGW
  Voice --> GIGW
  Audit --> GIGW
  Tenant --> GIGW
  Verify --> GIGW
```

---

## Gaps for municipal go-live

| Gap | Priority | Engineering action |
|-----|----------|-------------------|
| Per-tenant legal pages (privacy, terms) | P0 | CMS or static per `tenantId` — **not implemented** |
| Official logo / emblem placement | P1 | Tenant theme config — **not implemented** |
| GIGW accessibility audit artifact | P0 | Manual + axe evidence — **needs staging** |
| RTI/export workflow | P2 | Admin export API — **not implemented** |
| NIC cloud compliance paperwork | P1 | Client responsibility + our architecture docs |

---

## Evidence artifacts to collect (staging)

1. Screenshots: default + high-contrast + large text on `/report` and `/`
2. `evals/reports` accessibility JSON when `EVAL_RUN_A11Y=1`
3. Audit log sample (redacted) for officer transition
4. Data residency statement (asia-south1)
5. Usability test summary in [`USABILITY_TEST_PLAN.md`](../product/USABILITY_TEST_PLAN.md)

---

## Conclusion

Awaaz implements **substantive grievance-redressal and safety mechanics** suitable for GIGW-aligned deployments, with **citizen accessibility prefs** and **India-region hosting**. **Formal GIGW conformance** requires staging deployment, government branding/content, manual accessibility sign-off, and client-side certification processes — **needs staging** / **not implemented** in-repo.