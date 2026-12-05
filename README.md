# Awaaz — say it, and it gets fixed

Voice-first municipal grievance resolution on Google Gemini. A citizen speaks (English, Hindi, Bengali or a mix), Gemini understands, agents route, officers fix, Gemini checks the proof, and the citizen is told, by voice, in their own language. No app, no login.

Team **Zero Trust on the rocks** · Build with Google Gemini · Open Innovation: Real-World Voice AI.

**Live:** https://awaaz-912923310481.asia-south1.run.app · The Control Room has an “Enter as demo officer” button so reviewers can see the municipal side without credentials.

## Voice in every direction

| Channel | What you can do | Gemini surface |
|---|---|---|
| Citizen → Government | Speak a complaint with a photo and severity | one-hop multimodal audio + image → structured JSON |
| Government → Citizen | Live conversation: report, status, how-to-get-a-certificate, book a visit; spoken status callbacks | Gemini Live (barge-in, tool calls), Gemini TTS |
| Citizen → Citizen | “Me too” on a neighbour's issue, by tap or voice | Live tools |
| Municipal voice campaigns | Ask aloud in 3 languages, hear answers, cluster themes, hear the briefing | audio understanding, embeddings, TTS |
| Government operations | Run the queue by voice; cross-department support | Live tools, Agent Development Kit |

## Architecture

```
Browser (Next.js)
  ├─ HTTPS: voice + photo ──► Cloud Run (one service, keyless runtime SA)
  │                            Model Armor ► Gemini (asia-south1) ► Sensitive Data Protection
  │                            ► Firestore ► ADK routing agent ► ADK reply agent ► callback
  └─ WebSocket /ws/live ────► Live bridge ◄─► Gemini Live (asia-south1) ─► server-side tools
Firestore: tickets, grievances, campaigns, metrics, notifications · private Cloud Storage: media
```

- **One audio hop.** There is no separate speech-to-text service; Gemini hears the audio directly, so STT latency is part of the model latency.
- **One service** serves the UI, the API and the voice WebSocket. Clients never touch Firestore.
- **Priority:** `clusterKey = (type, subCategory, ward)`, `score = severity × ln(1 + open reports in 30 days + supporters)`. The citizen's severity is authoritative.
- **Closed loop:** New → Routed → In progress → Resolved → Closed. On resolve, Gemini compares before and after photos; the citizen confirms or reopens.
- **Agents (ADK):** the routing agent calls `lookup_similar_reports`, `assign_department`, `set_sla`, `request_support`, `escalate_emergency`; every call is stored on the ticket. A rule-based floor keeps tickets owned if the agent fails.
- **Metrics:** every model call records latency, time to classification, tokens by modality, cost at list price, model and region; p50/p95 and per-call detail are on the Control Room.

## Governance

Sensitive Data Protection redacts text before it is stored (fails closed). Model Armor screens typed text and transcripts for prompt injection. Officer routes need a signed, HttpOnly session checked on the server. Voice-agent tools run server-side under the caller's own role. Raw audio is never served to any client; the media bucket is private with 30-day deletion. Public endpoints are rate limited with a daily cap.

## Honest limits

Prototype: sample wards and a sample help corpus; seeded and replayed records are labelled as such; the demo officer button exists so judges can see the Control Room; phone/WhatsApp ingestion, BigQuery analytics and a full RBAC hierarchy are roadmap.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in
gcloud auth application-default login
npm run dev                  # http://localhost:3000
npm test && npm run typecheck
```

Runtime service account roles: `aiplatform.user`, `datastore.user`, `logging.logWriter`, `dlp.user`, `modelarmor.user`, and `storage.objectUser` on the media bucket. Deploy with `gcloud run deploy --source .`.

MIT licensed.
