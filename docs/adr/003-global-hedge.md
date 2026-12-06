# ADR 003: Latency hedge to global Gemini endpoint

**Status:** Accepted with documented residency tradeoff  
**Date:** 2025-12-06  
**Evidence:** **implemented** in `lib/understand.ts`

---

## Context

Cold or throttled regional Gemini calls can take 5–15s (README). Citizens abandon slow intake. Regional endpoint may stall without failing.

Risk G-10 / R-10: citizen content may be processed on global endpoint when hedge fires.

---

## Decision

1. After `HEDGE_MS` (3500ms) without regional response, start parallel request to global endpoint.
2. First successful result wins; timer cleared on regional success.

Constants: `HEDGE_MS = 3500` in `lib/understand.ts`.

---

## Consequences

**Positive**

- Better p95 intake latency under regional stalls.

**Negative**

- Data residency: complaint audio/text may leave preferred region.
- Additional cost when both requests run.

---

## Mitigations (operational)

- Configure regional endpoint as primary for deployment region.
- Monitor hedge rate via telemetry (**needs staging**).
- Option env flag to disable hedge — **not implemented** in code at ADR time.

---

## Verification

| Check | Label |
|-------|-------|
| Code path exists | **verified** |
| Residency compliance sign-off | **needs staging** legal/ops |