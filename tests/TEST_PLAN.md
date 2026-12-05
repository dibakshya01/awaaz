# Awaaz test plan

## How to run

| Suite | Command | Needs |
|---|---|---|
| Unit | `npm test` | nothing |
| Types | `npm run typecheck` | nothing |
| Abuse (hostile HTTP) | `BASE=<url> npm run test:abuse` | a running server |
| Browser flows at 1440, 820 and 390 px | `BASE=<url> ACTIVATION=<officer passcode> npm run test:e2e` | a running server, Chrome |
| Clean up test records | `npx vite-node --config vitest.config.ts scripts/qa-cleanup.ts` | project credentials |

The browser and abuse suites call real Google Cloud services and create records marked `Qa` or `@qa.example.com`.

## Test cases

### A. Citizen intake and understanding
| ID | Case | Expected |
|---|---|---|
| A1 | Spoken report in English, Hindi, Bengali | transcript in native script, correct category |
| A2 | Report with photo | photo described, stored privately |
| A3 | Typed report, no media | ticket created; Control Room still loads |
| A4 | Phone number spoken | redacted before storage |
| A5 | Prompt injection typed or spoken | refused, no ticket |
| A6 | Wrong upload type, oversized file, severity 99, no identity | rejected with a clear error |
| A7 | Real microphone on iPhone Safari and Android Chrome | records, level meter moves, plays back (**human**) |

### B. Ticket loop
| ID | Case | Expected |
|---|---|---|
| B1 | Agent routing | department, deadline, trace stored; emergency only when justified |
| B2 | Officer moves Routed → In progress → Resolved | citizen update written in their language |
| B3 | Resolve with the unchanged before-photo | blocked as not fixed; override is recorded |
| B4 | Resolve with a repaired photo | accepted |
| B5 | Official marks closed; citizen objects within 48 h, or does not | objection reopens (only the reporter may); otherwise it closes automatically; no one can close it early |
| B6 | Spoken callback | audio plays; other citizens get 403; plays on iPhone (**human**) |
| B7 | Email callback | delivered when an email key is configured |
| B8 | New low-priority ticket | findable in the Control Room by search |

### C. Voice
| ID | Case | Expected |
|---|---|---|
| C1 | Live citizen call: help, status, file a report, me too | correct tool calls, reply in caller's language |
| C2 | Barge-in | agent stops speaking (**human**) |
| C3 | Live officer call | priorities and actions; refused without officer session |
| C4 | Campaign: launch, answer by voice, off-topic answer, themes, spoken briefing | off-topic refused; themes counted from clusters |

### D. Accounts and roles
| ID | Case | Expected |
|---|---|---|
| D1 | Citizen sign-up, log out, log in on a clean browser | same reports return; nothing visible after logout |
| D2 | Wrong password, unknown account | same message; rate limited |
| D3 | Officer sign-up without activation code | refused |
| D4 | Forged cookie, cross-site POST, citizen opening officer data | refused |
| D5 | Google sign-in | works once a client ID is configured (**human**) |

### E. Coverage, petitions, leads
| ID | Case | Expected |
|---|---|---|
| E1 | Onboarded area, alias spelling | "is on Awaaz" |
| E2 | New area, citizen path | petition created once, one signature each, contacts labelled sample |
| E3 | Same area in different case | joins the existing petition |
| E4 | Official path | lead stored with consent; never readable through any API |
| E5 | Markup or path characters as an area | refused |

### F. Interface
| ID | Case | Expected |
|---|---|---|
| F1 | Every page at 1440, 820, 390 | renders, no page errors, no 5xx, no sideways scroll |
| F2 | Light and dark themes | readable, no flash on load |
| F3 | Install to home screen | opens standalone with icon (**human**) |
| F4 | Keyboard only, reduced motion | usable; motion stops |

## Rounds

| Round | Angle | Result |
|---|---|---|
| 1 | Unit tests and types | 13 grew to 18 tests; all pass |
| 2 | Hostile requests (`abuse.mjs`) | 40 of 40 pass locally, including disguised uploads, forged cookies, cross-site posts and rate limits |
| 3 | Browser flows at 1440, 820, 390 px | first run 7 of 12; fixed a hidden-new-ticket bug and test timing; now 18 of 18 |
| 4 | Independent adversarial security review | 15 findings. Fixed: disguised-HTML photo (stored XSS), email to arbitrary addresses, shared daily quota, demo officer powers and session revocation, Google account takeover path, anonymous id in URLs, limiter reset, voice session hogging, model-only state changes, body size limits, socket errors. Accepted for the prototype: per-instance limits, anonymous identities can be rotated |
| 5 | Independent adversarial correctness review | 15 findings. Fixed: officer could close tickets, latency figure distorted by noise, stale repair photo after reopen, ticket panel jumping, duplicate tickets after late failures, callback failure hiding a transition, microphone left open, spoken ward ignored, priority double counting, mixed cost definitions, stale audio, demo logout losing reports, overstated claims. Control Room filters then covered only top and recent tickets (fixed in round 9) |
| 6 | Live deployment (5 Dec) | 36 of 36 hostile checks (password cases run only locally); 13 of 15 browser flows; live citizen voice call and the officer Confirm step verified. The two misses, and one on a rerun, were the demo-request form answering 429: its limit of 4 requests per 10 minutes per address, confirmed in the logs. The same flow passes on desktop and locally at all sizes |

| 7 | Browser microphone and latency (5 Dec night) | spoken English and Bengali reports and a live call through the real recorder with a simulated microphone; 12 spoken reports: classification median 1.0 s, no errors |

| 8 | Email callback on the live site (5 Dec night) | a report with an approved address: routing and In progress emails both marked sent and confirmed in the inbox |
| 9 | Reviewer pass and open allowance (6 Dec) | 21 unit tests; 44 of 44 hostile checks and 18 of 18 browser flows locally; 40 of 40 hostile checks live; visitor versus reviewer checked live, plus one live voice call each. Live browser flows: 9 of 10, the miss being the demo-request form's rate limit after repeated runs |
| 10 | Mailbox sending (6 Dec) | 22 unit tests; against a local fake mail server a reviewer's report was mailed and a visitor's was not; 12 of 12 desktop and phone flows locally |
| 11 | Resident and city split, talking report flow, knowledge base (6 Dec) | 49 of 49 hostile checks locally, 45 of 45 live; 18 of 18 browser flows locally; spoken auto-stop and ward follow-up with a simulated microphone; the reviewer path in a single browser checked live |

### Still needs a human

A7, B6 on iPhone, C2, D5, F3: real microphones, speakers and phones.
