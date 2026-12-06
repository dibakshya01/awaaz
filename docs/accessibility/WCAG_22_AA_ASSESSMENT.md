# WCAG 2.2 Level AA — applicability assessment

**Last updated:** 6 December 2026  
**Important:** This document is an **internal engineering assessment**. It does **not** constitute WCAG 2.2 AA certification, a VPAT, or a legal conformance claim.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented** · **N/A** (out of scope for current surface)

---

## Scope

| In scope | Out of scope |
|----------|----------------|
| Web app: marketing, citizen, control, auth | Native iOS/Android apps (**not implemented**) |
| PWA shell (`manifest.webmanifest`, `sw.js`) | Third-party Gemini Live audio UI internals |
| Global chrome (`Shell.tsx`) | PDF brochure generation fidelity |

**Baseline URL for manual review:** Staging or pilot deployment — **needs staging** for frozen snapshot.

---

## Conformance target

**Target level:** WCAG 2.2 AA (where applicable to municipal web service).

**Automation:** `npm run eval:a11y` documents that automation alone is insufficient — **verified implemented** (`evals/accessibility/run-axe.ts` scenario `A11Y-POLICY`).

---

## Global controls (product-wide)

| Control | Implementation | WCAG themes | Status |
|---------|----------------|-------------|--------|
| Larger text | `A11yPrefs` → `data-a11y-large` + 18px root | 1.4.4 Resize text | **verified implemented** |
| Higher contrast | `data-a11y-contrast` CSS variables | 1.4.3 Contrast (minimum) | **verified implemented**; **needs staging** measure all states |
| Reduce motion | `data-a11y-motion` disables anim/transitions | 2.3.3 Animation from interactions | **verified implemented** |
| Theme toggle | `ThemeToggle` light/dark | 1.4.3 | **verified implemented** |
| Skip / sr-only | `.sr-only` on A11y button | 4.1.2 Name, Role, Value | **partial** — skip link **not implemented** |

---

## WCAG 2.2 criteria — selected applicability matrix

Status key: **Met (staging)** = likely met pending verification; **Partial**; **Not met**; **N/A**

### Perceivable

| Criterion | Applicability | Assessment | Evidence |
|-----------|---------------|------------|----------|
| 1.1.1 Non-text Content | Yes | **Partial** | Icons have `aria-hidden`; decorative map — **needs staging** alt audit |
| 1.2.1–1.2.5 Time-based media | Partial | **Partial** | Voice-first; transcripts not always shown for TTS — **needs staging** |
| 1.3.1 Info and Relationships | Yes | **Partial** | Form labels on report path — **needs staging** axe + manual |
| 1.3.2 Meaningful Sequence | Yes | **Partial** | **needs staging** |
| 1.4.3 Contrast (Minimum) | Yes | **Partial** | High-contrast mode helps; default theme — **needs staging** |
| 1.4.4 Resize text | Yes | **Met (staging)** | Large text mode + browser zoom |
| 1.4.10 Reflow | Yes | **needs staging** | Mobile layouts exist |
| 1.4.11 Non-text Contrast | Yes | **needs staging** | Focus rings / controls |
| 1.4.12 Text Spacing | Yes | **needs staging** | |

### Operable

| Criterion | Applicability | Assessment | Evidence |
|-----------|---------------|------------|----------|
| 2.1.1 Keyboard | Yes | **Partial** | A11y panel operable; Live mic may need pointer — **needs staging** keyboard-only report |
| 2.1.2 No Keyboard Trap | Yes | **needs staging** | Dialog `a11y-panel` — verify focus trap |
| 2.4.1 Bypass Blocks | Yes | **Not met** | No skip navigation link — **not implemented** |
| 2.4.2 Page Titled | Yes | **verified implemented** | Next.js metadata per route |
| 2.4.3 Focus Order | Yes | **needs staging** | |
| 2.4.4 Link Purpose | Yes | **needs staging** | |
| 2.4.6 Headings and Labels | Yes | **Partial** | |
| 2.4.7 Focus Visible | Yes | **needs staging** | |
| 2.5.7 Dragging Movements | N/A | **N/A** | No essential drag UI |
| 2.5.8 Target Size (Minimum) | Yes | **Partial** | 44px min in large-text CSS — **verified implemented** |

### Understandable

| Criterion | Applicability | Assessment | Evidence |
|-----------|---------------|------------|----------|
| 3.1.1 Language of Page | Yes | **verified implemented** | `lib/i18n` + `lang` on html — **needs staging** verify |
| 3.2.3 Consistent Navigation | Yes | **verified implemented** | Shell tabs |
| 3.3.1 Error Identification | Yes | **Partial** | HTTP errors; form validation — **needs staging** |
| 3.3.2 Labels or Instructions | Yes | **needs staging** | |

### Robust

| Criterion | Applicability | Assessment | Evidence |
|-----------|---------------|------------|----------|
| 4.1.2 Name, Role, Value | Yes | **Partial** | A11y dialog has `role="dialog"` — **verified implemented** |
| 4.1.3 Status Messages | Yes | **needs staging** | Live regions for async updates |

---

## WCAG 2.2 new criteria (2.2-specific)

| Criterion | Assessment | Notes |
|-----------|------------|-------|
| 2.4.11 Focus Not Obscured (Minimum) | **needs staging** | Sticky header |
| 2.5.7 Dragging Movements | **N/A** | |
| 2.5.8 Target Size (Minimum) | **Partial** | Large-text mode targets |
| 3.2.6 Consistent Help | **Partial** | A11y + language in header |
| 3.3.7 Redundant Entry | **needs staging** | |
| 3.3.8 Accessible Authentication (Minimum) | **Partial** | No CAPTCHA; password login — **needs staging** |

---

## Voice-specific accessibility (non-WCAG but product-critical)

| Topic | Status |
|-------|--------|
| Text alternative to voice reporting | **verified implemented** (typing path) |
| Optional voice (not required) | Stated in A11y panel copy — **verified implemented** |
| Live call without vision | **needs staging** |

---

## Remediation backlog (priority)

1. Add skip link to main content — **not implemented**
2. Run axe on `/`, `/report`, `/control`, `/login` — **needs staging**
3. Manual VoiceOver + TalkBack on T-R1 journey — see [`ACCESSIBILITY_TEST_PLAN.md`](ACCESSIBILITY_TEST_PLAN.md)
4. Focus management for `a11y-panel` open/close — **needs staging**
5. Document contrast ratios for default + high-contrast themes — **needs staging**

---

## Sign-off

| Role | Name | Date | WCAG claim |
|------|------|------|------------|
| Engineering | _pending_ | | No certification |
| Accessibility reviewer | _pending_ | | Manual evidence only |

**No certification claim** until independent audit completes with dated test report.