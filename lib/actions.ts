/** Ticket actions shared by the web APIs and the voice agents. */
import { draftCallback } from "./agents";
import { audit } from "./audit";
import { sendCallback } from "./notify";
import { OBJECTION_HOURS, objectionLine, STATE_LABEL } from "./lifecycle";
import { assertPolicyTransition, identicalMediaForbidden } from "./policy/engine";
import { redact } from "./safety";
import { getMedia, getTicket, HttpError, mutateTicket, newId, putMedia } from "./store";
import { mediaPath } from "./tenant";
import { verifyFix } from "./verify";
import type { CitizenUpdate, Ticket, TicketState, Verification } from "./types";

type Img = { data: Buffer; mime: string };

export async function officerTransition(id: string, to: TicketState, opts: { note?: string; after?: Img; override?: boolean; by?: string; demo?: boolean } = {}) {
  const current = await getTicket(id);
  if (!current) throw new HttpError(404, "Ticket not found");
  assertPolicyTransition(current, to, "officer");
  const requestId = newId("REQ");
  const note = opts.note?.trim() ? (await redact([opts.note.slice(0, 400)])).texts[0].replace(/(https?:\/\/|www\.)\S+/gi, "[link removed]") : "";

  let verification: Verification | undefined, afterPath: string | undefined;
  if (to === "Resolved" && opts.after) {
    const before = current.media.image ? await getMedia(current.media.image).catch(() => undefined) : undefined;
    const same = identicalMediaForbidden(before?.data, opts.after.data);
    if (!same.allow) {
      verification = { verdict: "not_fixed", reason: same.reason, confidence: 1 };
      if (!opts.override) return { ticket: current, blocked: verification };
      verification.officerOverride = true;
    } else {
      verification = await verifyFix(current, before, opts.after, requestId);
      if (verification.verdict === "not_fixed" && !opts.override) return { ticket: current, blocked: verification };
      if (verification.verdict === "not_fixed") verification.officerOverride = true;
    }
    afterPath = await putMedia(mediaPath(current.tenantId || "pilot", id, `after-${requestId}.${opts.after.mime.split("/")[1]}`), opts.after.data, opts.after.mime);
  }
  const now = new Date().toISOString();
  let ticket = await mutateTicket(id, (t) => {
    assertPolicyTransition(t, to, "officer");
    return {
      ...t, status: to, resolvedAt: to === "Resolved" ? now : t.resolvedAt, objectUntil: to === "Resolved" ? new Date(Date.parse(now) + OBJECTION_HOURS * 3600_000).toISOString() : undefined, verification: to === "Resolved" || to === "InProgress" ? verification : t.verification,
      media: to === "Resolved" || to === "InProgress" ? { audio: t.media.audio, image: t.media.image, after: afterPath } : t.media,
      lifecycle: [...t.lifecycle, { state: to, at: now, by: opts.by || "officer", note: [note, verification ? `Photo check: ${verification.verdict}` : to === "Resolved" ? "Resolved without a photo" : ""].filter(Boolean).join(" · ") || undefined }],
    };
  });
  await audit({ action: "ticket_transition", tenantId: ticket.tenantId || "pilot", actor: opts.by || "officer", resource: id, detail: { to }, ok: true });
  // Close the loop: tell the citizen.
  let update: CitizenUpdate = { at: new Date().toISOString(), message: `Awaaz update: your report ${id} is now ${STATE_LABEL[to]}.`, channel: "onscreen", delivery: "shown", state: to };
  try {
    const drafted = await draftCallback(ticket, note, requestId);
    update = await sendCallback(ticket, to === "Resolved" ? `${drafted} ${objectionLine(ticket.language)}` : drafted);
  }
  catch (e) { console.error("callback_failed", (e as Error).message); }
  try { ticket = await mutateTicket(id, (t) => ({ ...t, updates: [...t.updates, update] })); }
  catch (e) { console.error("callback_store_failed", (e as Error).message); }
  return { ticket, update };
}

/** The resident cannot close a ticket, but can object to a closure within the window, which reopens it. */
export async function citizenObject(id: string, citizenHash: string, reason = "") {
  const why = reason.trim() ? (await redact([reason.slice(0, 300)])).texts[0] : "";
  return mutateTicket(id, (t) => {
    if (t.citizenHash !== citizenHash) throw new HttpError(403, "Only the person who reported this can object");
    if (t.status === "Closed") throw new HttpError(409, `The ${OBJECTION_HOURS} hour objection window has passed. Please file a new report.`);
    if (t.status !== "Resolved") throw new HttpError(409, "This ticket has not been closed, so there is nothing to object to");
    return {
      ...t, status: "InProgress", objectUntil: undefined, objections: (t.objections || 0) + 1, verification: undefined, media: { audio: t.media.audio, image: t.media.image },
      lifecycle: [...t.lifecycle, { state: "InProgress", at: new Date().toISOString(), by: "citizen", note: why ? `Objected: ${why}` : "Objected: not fixed" }],
    };
  });
}

/** Citizen-to-citizen corroboration: "me too" raises the frequency signal. */
export async function support(id: string, citizenHash: string): Promise<Ticket> {
  return mutateTicket(id, (t) => {
    if (t.citizenHash === citizenHash) throw new HttpError(409, "This is already your report");
    if (t.status === "Resolved" || t.status === "Closed") throw new HttpError(409, "This issue is already resolved");
    return t.supporters.includes(citizenHash) || t.supporters.length >= 500 ? t : { ...t, supporters: [...t.supporters, citizenHash] };
  });
}
