/** Ticket actions shared by the web APIs and the voice agents. */
import { draftCallback } from "./agents";
import { sendCallback } from "./notify";
import { canTransition, OBJECTION_HOURS, objectionLine, STATE_LABEL } from "./lifecycle";
import { redact } from "./safety";
import { getMedia, getTicket, HttpError, mutateTicket, newId, putMedia } from "./store";
import { verifyFix } from "./verify";
import type { CitizenUpdate, Ticket, TicketState, Verification } from "./types";

type Img = { data: Buffer; mime: string };

export async function officerTransition(id: string, to: TicketState, opts: { note?: string; after?: Img; override?: boolean; by?: string; demo?: boolean } = {}) {
  const current = await getTicket(id);
  if (!current) throw new HttpError(404, "Ticket not found");
  if (!canTransition(current.status, to)) throw new HttpError(409, `Cannot move from ${STATE_LABEL[current.status]} to ${STATE_LABEL[to]}`);
  if (to === "Closed") throw new HttpError(403, "Mark it closed; it becomes final after the resident's objection window");
  const requestId = newId("REQ");
  const note = opts.note?.trim() ? (await redact([opts.note.slice(0, 400)])).texts[0].replace(/(https?:\/\/|www\.)\S+/gi, "[link removed]") : "";

  let verification: Verification | undefined, afterPath: string | undefined;
  if (to === "Resolved" && opts.after) {
    const before = current.media.image ? await getMedia(current.media.image).catch(() => undefined) : undefined;
    verification = await verifyFix(current, before, opts.after, requestId);
    afterPath = await putMedia(`${id}/after-${requestId}.${opts.after.mime.split("/")[1]}`, opts.after.data, opts.after.mime);
    // Only a clear "fixed" closes on its own. "not_fixed", "unclear" and a failed check all need the officer's recorded override.
    if (verification.verdict !== "fixed" && !opts.override) return { ticket: current, blocked: verification };
    if (verification.verdict !== "fixed") verification.officerOverride = true;
  }
  const now = new Date().toISOString();
  let ticket = await mutateTicket(id, (t) => {
    if (!canTransition(t.status, to)) throw new HttpError(409, "The ticket changed in the meantime. Refresh and try again.");
    return {
      ...t, status: to, resolvedAt: to === "Resolved" ? now : t.resolvedAt, objectUntil: to === "Resolved" ? new Date(Date.parse(now) + OBJECTION_HOURS * 3600_000).toISOString() : undefined, verification: to === "Resolved" || to === "InProgress" ? verification : t.verification,
      media: to === "Resolved" || to === "InProgress" ? { audio: t.media.audio, image: t.media.image, after: afterPath } : t.media,
      lifecycle: [...t.lifecycle, { state: to, at: now, by: opts.by || "officer", note: [note, verification ? `Photo check: ${verification.verdict}` : to === "Resolved" ? "Resolved without a photo" : ""].filter(Boolean).join(" · ") || undefined }],
    };
  });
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

/** The reporter adds a photo or the exact place after sending. The photo stays with the department; it is never put on the public feed from here. */
export async function citizenAttach(id: string, citizenHash: string, add: { image?: { data: Buffer; mime: string }; geo?: { lat: number; lng: number } }) {
  const before = await getTicket(id);
  if (!before) throw new HttpError(404, "Ticket not found");
  if (before.citizenHash !== citizenHash) throw new HttpError(403, "Only the person who reported this can add to it");
  if (before.status === "Closed") throw new HttpError(409, "This ticket is closed. Please file a new report.");
  if (add.image && before.media.image) throw new HttpError(409, "This report already has a photo");
  const path = add.image ? await putMedia(`${id}/before.${add.image.mime === "image/png" ? "png" : add.image.mime === "image/webp" ? "webp" : "jpeg"}`, add.image.data, add.image.mime) : undefined;
  if (add.image && !path) throw new HttpError(503, "The photo could not be stored. Try again.");
  return mutateTicket(id, (t) => {
    if (t.citizenHash !== citizenHash) throw new HttpError(403, "Only the person who reported this can add to it");
    const what = [path && "a photo", add.geo && "the exact location"].filter(Boolean).join(" and ");
    return { ...t, ...(add.geo ? { geo: add.geo } : {}), ...(path ? { hasPhoto: true, media: { ...t.media, image: path } } : {}),
      lifecycle: [...t.lifecycle, { state: t.status, at: new Date().toISOString(), by: "citizen", note: `Reporter added ${what}` }] };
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
