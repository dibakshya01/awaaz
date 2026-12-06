import { Firestore, FieldValue } from "@google-cloud/firestore";
import { Storage } from "@google-cloud/storage";
import { config } from "./config";
import { settle } from "./lifecycle";
import type { Metric, Ticket } from "./types";

let _db: Firestore | undefined;
let _storage: Storage | undefined;
export const db = () => (_db ??= new Firestore({ projectId: config.project || undefined, ignoreUndefinedProperties: true }));
const storage = () => (_storage ??= new Storage({ projectId: config.project || undefined }));

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;

/** Firestore drops empty or absent maps and arrays; every reader gets a complete ticket. */
export const hydrate = (t: Partial<Ticket>): Ticket =>
  settle({ ...t, media: t.media ?? {}, supporters: t.supporters ?? [], collaborators: t.collaborators ?? [], updates: t.updates ?? [], lifecycle: t.lifecycle ?? [], agentTrace: t.agentTrace ?? [] } as Ticket);

let ticketCache: { at: number; rows: Promise<Ticket[]>; fresh?: Promise<Ticket[]> } | undefined;
const readTickets = (limit: number) => db().collection("tickets").orderBy("createdAt", "desc").limit(limit).get().then((s) => {
  // Readers already see lapsed windows as Closed; this also writes that down.
  s.docs.filter((d) => d.data().status === "Resolved" && hydrate(d.data() as Ticket).status === "Closed").slice(0, 20)
    .forEach((d) => mutateTicket(d.id, (t) => t).catch((e) => console.error("auto_close_failed", (e as Error).message)));
  return s.docs.map((d) => hydrate(d.data() as Ticket));
});
/**
 * Newest tickets, cached because dashboards poll. Up to 10 s old is served as is. Between 10 s and 2 min old it is
 * still served at once while a new read runs behind it, so no visitor waits on the database. Writes on this
 * instance clear the cache, so the person who just changed something always reads it back fresh.
 */
export function listTickets(limit = 3000): Promise<Ticket[]> {
  const age = ticketCache ? Date.now() - ticketCache.at : Infinity;
  if (!ticketCache || age > 120_000) {
    const rows = readTickets(limit);
    const mine = (ticketCache = { at: Date.now(), rows });
    rows.catch(() => { if (ticketCache === mine) ticketCache = undefined; });
  } else if (age > 10_000 && !ticketCache.fresh) {
    const held = ticketCache, fresh = (held.fresh = readTickets(limit));
    fresh.then(() => { if (ticketCache === held) ticketCache = { at: Date.now(), rows: fresh }; }, () => { held.fresh = undefined; });
  }
  return ticketCache.rows;
}
export const ticketsChanged = () => { ticketCache = undefined; };
export async function getTicket(id: string): Promise<Ticket | null> {
  const d = await db().collection("tickets").doc(id).get();
  return d.exists ? hydrate(d.data() as Ticket) : null;
}
export async function clusterTickets(key: string): Promise<Ticket[]> {
  const snap = await db().collection("tickets").where("clusterKey", "==", key).limit(2000).get();
  return snap.docs.map((d) => hydrate(d.data() as Ticket));
}

/** Read-modify-write inside a transaction so concurrent officer and citizen actions cannot clobber state. */
export async function mutateTicket(id: string, fn: (t: Ticket) => Ticket): Promise<Ticket> {
  const ref = db().collection("tickets").doc(id);
  const out = await db().runTransaction(async (tx) => {
    const d = await tx.get(ref);
    if (!d.exists) throw new HttpError(404, "Ticket not found");
    const next = fn(hydrate(d.data() as Ticket));
    next.updatedAt = new Date().toISOString();
    tx.set(ref, next);
    tx.set(db().collection("grievances").doc(next.grievanceId), { status: next.status, updatedAt: next.updatedAt }, { merge: true });
    return next;
  });
  ticketsChanged();
  return out;
}

export async function saveMetric(m: Metric) {
  console.log(JSON.stringify({ severity: "INFO", message: "model_call", ...m }));
  try { await db().collection("metrics").add(m); metricCache = undefined; } catch (e) { console.error("metric_write_failed", (e as Error).message); }
}
const METRIC_ROWS = 2500;
let metricCache: { at: number; rows: Promise<Metric[]> } | undefined;
/** Newest metrics, cached briefly because the Control Room polls. A metric written on this instance clears the cache. */
export function listMetrics(limit = METRIC_ROWS): Promise<Metric[]> {
  if (!metricCache || Date.now() - metricCache.at > 10_000) {
    const rows = db().collection("metrics").orderBy("createdAt", "desc").limit(METRIC_ROWS).get().then((s) => s.docs.map((d) => d.data() as Metric));
    rows.catch(() => (metricCache = undefined));
    metricCache = { at: Date.now(), rows };
  }
  return metricCache.rows.then((r) => r.slice(0, limit));
}

/** Global daily cap: a public, no-login URL must not be able to drain the credits. */
export type Budget = "report" | "live" | "campaign" | "officer" | "speech" | "mail" | "assist";
const SHARE: Record<Budget, number> = { report: 1, live: 0.75, campaign: 1, officer: 0.5, speech: 1.5, mail: 0.1, assist: 1.5 };
/** Returns a slot to the daily pool. */
export async function releaseDailySlot(budget: Budget, reviewer = false) {
  const key = reviewer ? `reviewer_${budget}` : budget;
  await db().collection("counters").doc(new Date().toISOString().slice(0, 10)).set({ [key]: FieldValue.increment(-1) }, { merge: true });
}
/** Open-web ceilings per day, kept low and counted apart so strangers can never use up the reviewers' pool. */
const OPEN: Record<Budget, number> = { report: 150, live: 60, campaign: 150, officer: 40, speech: 300, mail: 10, assist: 400 };
export async function takeDailySlot(budget: Budget = "report", reviewer = false): Promise<boolean> {
  const key = reviewer ? `reviewer_${budget}` : budget;
  const cap = reviewer ? config.dailyCallCap * SHARE[budget] : OPEN[budget];
  const ref = db().collection("counters").doc(new Date().toISOString().slice(0, 10));
  return db().runTransaction(async (tx) => {
    const used = ((await tx.get(ref)).data()?.[key] as number) || 0;
    if (used >= cap) return false;
    tx.set(ref, { [key]: FieldValue.increment(1) }, { merge: true });
    return true;
  });
}

export async function putMedia(path: string, data: Buffer, mime: string): Promise<string | undefined> {
  if (!config.mediaBucket && config.mediaDir) {
    try { const { mkdir, writeFile } = await import("node:fs/promises"), { dirname, join } = await import("node:path"); const f = join(config.mediaDir, path); await mkdir(dirname(f), { recursive: true }); await writeFile(f, data); return path; }
    catch (e) { console.error("media_write_failed", (e as Error).message); return undefined; }
  }
  if (!config.mediaBucket) return undefined;
  try {
    await storage().bucket(config.mediaBucket).file(path).save(data, { contentType: mime, resumable: false });
    return path;
  } catch (e) { console.error("media_write_failed", (e as Error).message); return undefined; }
}
export async function getMedia(path: string): Promise<{ data: Buffer; mime: string }> {
  if (!config.mediaBucket && config.mediaDir) {
    if (!/^[\w-]+\/[\w-]+\.\w+$/.test(path)) throw new HttpError(400, "Bad media path");
    const { readFile } = await import("node:fs/promises"), { join } = await import("node:path");
    return { data: await readFile(join(config.mediaDir, path)), mime: ({ jpeg: "image/jpeg", jpg: "image/jpeg", png: "image/png", webp: "image/webp", wav: "audio/wav" } as Record<string, string>)[path.split(".").pop()!] || "application/octet-stream" };
  }
  const file = storage().bucket(config.mediaBucket).file(path);
  const [[data], [meta]] = await Promise.all([file.download(), file.getMetadata()]);
  return { data, mime: meta.contentType || "application/octet-stream" };
}

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
