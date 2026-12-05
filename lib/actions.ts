/** Ticket actions shared by the web APIs and the voice agents. */
import { draftCallback } from "./agents";
import { sendCallback } from "./notify";
import { canTransition, STATE_LABEL } from "./lifecycle";
import { redact } from "./safety";
import { getMedia, getTicket, HttpError, mutateTicket, newId, putMedia } from "./store";
import { verifyFix } from "./verify";
import type { CitizenUpdate, Ticket, TicketState, Verification } from "./types";

type Img = { data: Buffer; mime: string };

export async function officerTransition(id: string, to: TicketState, opts: { note?: string; after?: Img; override?: boolean; by?: string; demo?: boolean } = {}) {
  const current = await getTicket(id);
  if (!current) throw new HttpError(404, "Ticket not found");
  if (!canTransition(current.status, to)) throw new HttpError(409, `Cannot move from ${STATE_LABEL[current.status]} to ${STATE_LABEL[to]}`);
  if (to === "Closed") throw new HttpError(403, "Only the person who reported it can close a ticket");
  const requestId = newId("REQ");
  const note = opts.note?.trim() ? (await redact([opts.note.slice(0, 400)])).texts[0].replace(/(https?:\/\/|www\.)\S+/gi, "[link removed]") : "";

  let verification: Verification | undefined, afterPath: string | undefined;
  if (to === "Resolved" && opts.after) {
    const before = current.media.image ? await getMedia(current.media.image).catch(() => undefined) : undefined;
    verification = await verifyFix(current, before, opts.after, requestId);
    afterPath = await putMedia(`${id}/after-${requestId}.${opts.after.mime.split("/")[1]}`, opts.after.data, opts.after.mime);
    if (verification.verdict === "not_fixed" && !opts.override) return { ticket: current, blocked: verification };
    if (verification.verdict === "not_fixed") verification.officerOverride = true;
  }
  const now = new Date().toISOString();
  let ticket = await mutateTicket(id, (t) => {
    if (!canTransition(t.status, to)) throw new HttpError(409, "The ticket changed in the meantime. Refresh and try again.");
    return {
      ...t, status: to, resolvedAt: to === "Resolved" ? now : t.resolvedAt, verification: to === "Resolved" || to === "InProgress" ? verification : t.verification,
      media: to === "Resolved" || to === "InProgress" ? { audio: t.media.audio, image: t.media.image, after: afterPath } : t.media,
      lifecycle: [...t.lifecycle, { state: to, at: now, by: opts.by || "officer", note: [note, verification ? `Photo check: ${verification.verdict}` : to === "Resolved" ? "Resolved without a photo" : ""].filter(Boolean).join(" · ") || undefined }],
    };
  });
  // Close the loop: tell the citizen.
  let update: CitizenUpdate = { at: new Date().toISOString(), message: `Awaaz update: your report ${id} is now ${STATE_LABEL[to]}.`, channel: "onscreen", delivery: "shown", state: to };
  try { update = await sendCallback(ticket, await draftCallback(ticket, note, requestId)); }
  catch (e) { console.error("callback_failed", (e as Error).message); }
  try { ticket = await mutateTicket(id, (t) => ({ ...t, updates: [...t.updates, update] })); }
  catch (e) { console.error("callback_store_failed", (e as Error).message); }
  return { ticket, update };
}

/** The citizen has the last word on whether it was fixed. */
export async function citizenConfirm(id: string, citizenHash: string, fixed: boolean) {
  return mutateTicket(id, (t) => {
    if (t.citizenHash !== citizenHash) throw new HttpError(403, "Only the person who reported this can confirm it");
    if (t.status !== "Resolved") throw new HttpError(409, "This ticket is not awaiting your confirmation");
    const state: TicketState = fixed ? "Closed" : "InProgress";
    return { ...t, status: state, emergency: fixed ? false : t.emergency, lifecycle: [...t.lifecycle, { state, at: new Date().toISOString(), by: "citizen", note: fixed ? "Confirmed fixed" : "Reopened: not fixed" }] };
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
