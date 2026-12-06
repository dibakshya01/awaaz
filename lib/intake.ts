/** The hero pipeline: screen, understand, redact, ticket, route. One audio hop to Gemini. */
import { draftCallback, routeTicket } from "./agents";
import { recordCall } from "./gemini";
import { sendCallback, saveContact } from "./notify";
import { clusterFrequency, clusterKey, priorityScore } from "./priority";
import { redact, screen } from "./safety";
import { clusterTickets, db, HttpError, mutateTicket, newId, putMedia, ticketsChanged } from "./store";
import { DEFAULT_DEPARTMENT, WARDS } from "./taxonomy";
import { DEFAULT_TENANT } from "./tenant";
import { crossModalConflicts, validateMediaBytes } from "./security/gateway";
import { understand } from "./understand";
import { mediaPath } from "./tenant";
import type { AgentStep, Ticket } from "./types";

export interface IntakeInput {
  citizenHash: string;
  severity: number;
  ward: string;
  languageHint?: string;
  note?: string;
  email?: string;
  /** Filed under the reviewer pass. */
  reviewer?: boolean;
  /** Server-derived municipality id. */
  tenantId?: string;
  geo?: { lat: number; lng: number };
  audio?: { data: Buffer; mime: string };
  image?: { data: Buffer; mime: string };
  channel: Ticket["channel"];
  synthetic?: boolean;
  skipRouting?: boolean;
}
export type IntakeEvent =
  | { event: "understood"; classification: Record<string, unknown>; redactions: number; guard: Record<string, unknown>; ms: Record<string, number | null> }
  | { event: "ticket"; ticketId: string; grievanceId: string; priorityScore: number; frequency: number }
  | { event: "agent"; step: AgentStep }
  | { event: "done"; ticket: Ticket; acknowledgement: string; priorityScore: number; frequency: number };

export type NeedKind = "ward" | "details" | "question";
/** Something is missing. Nothing has been filed; the person is asked for it instead of being turned away. */
export class Need extends HttpError {
  constructor(public need: NeedKind, public heard: string, message: string) { super(422, message); }
}

/** Once the ticket is saved, a later failure must not tell the citizen to start again (and file it twice). */
async function after(step: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { console.error(`intake_${step}_failed`, (e as Error).message); }
}
const ext = (mime: string) => mime.split("/")[1]?.split(";")[0] || "bin";

export async function intake(input: IntakeInput, emit: (e: IntakeEvent) => void = () => {}) {
  const started = Date.now();
  const requestId = newId("REQ");
  if (!input.audio && !input.note?.trim()) throw new HttpError(400, "Record a short voice note or type a description");
  if (!Number.isInteger(input.severity) || input.severity < 1 || input.severity > 5) throw new HttpError(400, "Severity must be 1 to 5");
  if (input.ward && !WARDS.includes(input.ward)) throw new HttpError(400, "Choose a ward");

  validateMediaBytes({ note: input.note, audio: input.audio, image: input.image });

  const noteScreen = await screen(input.note || "");
  if (noteScreen.status === "blocked") throw new HttpError(422, "That text looks like an attempt to instruct the system, so it was not processed.");

  const u = await understand({ audio: input.audio, image: input.image, note: input.note, languageHint: input.languageHint });
  const c = u.classification;

  const [spokenScreen, red] = await Promise.all([screen(c.transcript), redact([c.transcript, c.summary, c.citizenSummary, c.photoObservation, input.note || ""])]);
  const [transcript, summary, citizenSummary, photoObservation, note] = red.texts;
  const blocked = spokenScreen.status === "blocked";
  const armorMs = (noteScreen.ms ?? 0) + (spokenScreen.ms ?? 0) || null;
  const understoodMs = Date.now() - started;
  const ward = input.ward || (WARDS.includes(c.wardMentioned) ? c.wardMentioned : "");
  const modality = input.audio && input.image ? "multimodal" as const : input.audio ? "audio" as const : input.image ? "image" as const : "text" as const;
  const metric = (ticketId?: string) => recordCall({
    requestId, ticketId, tenantId: input.tenantId || DEFAULT_TENANT, modality, language: c.language,
    step: "understand", location: u.location, usage: u.usage, llmMs: u.llmMs, e2eMs: understoodMs, ttftMs: u.ttftMs, classifiedMs: u.classifiedMs, armorMs, dlpMs: red.ms, synthetic: input.synthetic,
  });

  if (blocked) { await metric(); throw new HttpError(422, "The recording contains instructions aimed at the system, so no ticket was created."); }
  const heard = transcript || note || summary;
  if (c.intent === "question" && !c.isCivicIssue && !c.hazard) { await metric(); throw new Need("question", heard, "That sounds like a question. Ask it in a live call."); }
  if (!c.isCivicIssue) { await metric(); throw new Need("details", heard, "We could not hear a civic issue in that. Please describe the problem again."); }
  if (!ward) { await metric(); throw new Need("ward", heard, "We could not tell which ward. Say the ward name, or choose it."); }

  const conflicts = crossModalConflicts({
    noteWard: ward || input.ward,
    imageWardHint: c.wardMentioned,
    noteSeverity: input.severity,
    modelSeverity: c.modelSeverity,
    photoMatchesReport: c.photoMatchesReport,
  });
  if (conflicts.includes("photo_mismatch")) {
    await metric();
    throw new Need("details", heard, "The photo does not seem to match the report. Please retake the photo or clarify the issue in text.");
  }
  if (conflicts.includes("ward_mismatch") && input.image) {
    await metric();
    throw new Need("ward", heard, "The photo and the text point to different wards. Please confirm the ward.");
  }

  emit({
    event: "understood",
    classification: { type: c.type, subCategory: c.subCategory, language: c.language, sentiment: c.sentiment, hazard: c.hazard, modelSeverity: c.modelSeverity, transcript, summary, citizenSummary, photoObservation, photoMatchesReport: c.photoMatchesReport, wardMentioned: c.wardMentioned, confidence: c.confidence },
    redactions: red.count,
    guard: { redaction: red.ok ? "ok" : "unavailable", screening: spokenScreen.status === "skipped" ? noteScreen.status : spokenScreen.status },
    ms: { classified: u.classifiedMs, model: u.llmMs, redaction: red.ms, screening: armorMs, endToEnd: understoodMs },
  });

  const ticketId = newId("AW"), grievanceId = newId("GR"), now = new Date().toISOString();
  const tenantId = input.tenantId || DEFAULT_TENANT;
  const key = clusterKey(c.type, c.subCategory, ward);
  const media: Ticket["media"] = {
    audio: input.audio && (await putMedia(mediaPath(tenantId, ticketId, `audio.${ext(input.audio.mime)}`), input.audio.data, input.audio.mime)),
    image: input.image && (await putMedia(mediaPath(tenantId, ticketId, `before.${ext(input.image.mime)}`), input.image.data, input.image.mime)),
  };
  let ticket: Ticket = {
    id: ticketId, tenantId, version: 1, grievanceId, citizenHash: input.citizenHash, type: c.type, subCategory: c.subCategory, ward, clusterKey: key,
    severity: input.severity, modelSeverity: c.modelSeverity, summary, citizenSummary, transcript, language: c.language, sentiment: c.sentiment,
    photoObservation, hazard: c.hazard, status: "New", department: "", routingReason: "", emergency: false, slaHours: 0, slaDueAt: "",
    createdAt: now, updatedAt: now, lifecycle: [{ state: "New", at: now, by: "citizen" }], agentTrace: [], updates: [], supporters: [], collaborators: [],
    hasPhoto: !!input.image, hasAudio: !!input.audio, media, redactions: red.count, hasContact: !!input.email, seed: false, synthetic: input.synthetic, channel: input.channel,
  };
  const batch = db().batch();
  batch.set(db().collection("grievances").doc(grievanceId), {
    id: grievanceId, citizenId: input.citizenHash, channel: input.channel, type: c.type, subCategory: c.subCategory, severity: input.severity, painType: c.type,
    description: note || summary, transcript, language: c.language, mediaUrls: Object.values(media).filter(Boolean), geo: input.geo ?? null, ward,
    sentiment: c.sentiment, status: "New", clusterKey: key, createdAt: now, updatedAt: now,
  });
  if (input.geo) ticket.geo = input.geo;
  batch.set(db().collection("tickets").doc(ticketId), ticket);
  await batch.commit();
  ticketsChanged();
  await after("contact", async () => { if (input.email) await saveContact(ticketId, input.email, input.reviewer); });
  await after("metric", async () => { await metric(ticketId); });

  let frequency = 1;
  await after("frequency", async () => { frequency = clusterFrequency(await clusterTickets(key)).get(key) || 1; });
  const score = priorityScore(input.severity, frequency);
  emit({ event: "ticket", ticketId, grievanceId, priorityScore: score, frequency });

  let acknowledgement = citizenSummary;
  if (!input.skipRouting) await after("routing", async () => {
    const r = await routeTicket(ticket, requestId, (step) => emit({ event: "agent", step }));
    const routedAt = new Date().toISOString();
    ticket = await mutateTicket(ticketId, (t) => ({
      ...t, status: "Routed", department: r.department, routingReason: r.reason, collaborators: r.collaborators, emergency: r.emergency, slaHours: r.slaHours,
      slaDueAt: new Date(Date.parse(t.createdAt) + r.slaHours * 3600_000).toISOString(), agentTrace: r.trace,
      lifecycle: [...t.lifecycle, { state: "Routed", at: routedAt, by: r.fallback ? "rules" : "routing agent", note: r.reason }],
    }));
    acknowledgement = r.acknowledgement || (await draftCallback(ticket, "", requestId));
    const update = await sendCallback(ticket, acknowledgement.includes(ticket.id) ? acknowledgement : `${acknowledgement} (${ticket.id})`);
    ticket = await mutateTicket(ticketId, (t) => ({ ...t, updates: [...t.updates, update] }));
    acknowledgement = update.message;
  });
  else {
    const dept = DEFAULT_DEPARTMENT[c.type];
    ticket = await mutateTicket(ticketId, (t) => ({ ...t, status: "Routed", department: dept, routingReason: "Rule-based routing (bulk replay)", slaHours: 96, slaDueAt: new Date(Date.now() + 96 * 3600_000).toISOString(), lifecycle: [...t.lifecycle, { state: "Routed", at: new Date().toISOString(), by: "rules" }] }));
  }
  emit({ event: "done", ticket, acknowledgement, priorityScore: score, frequency });
  return { ticket, acknowledgement, priorityScore: score, frequency };
}
