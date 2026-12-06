/** What leaves the server. Citizen hashes, media paths and contacts never do. */
import { objectionDeadline } from "./lifecycle";
import { rank } from "./priority";
import type { Ticket } from "./types";

type Ranked = Ticket & { frequency: number; priorityScore: number };

export function officerView(t: Ranked) {
  const { citizenHash: _c, media, supporters, ...rest } = t;
  return { ...rest, supporterCount: supporters.length, hasAfterPhoto: !!media.after, hasStoredPhoto: !!media.image, hasStoredAudio: !!media.audio };
}
export function publicView(t: Ranked, me?: string) {
  return {
    id: t.id, type: t.type, subCategory: t.subCategory, ward: t.ward, status: t.status, severity: t.severity, frequency: t.frequency, priorityScore: t.priorityScore,
    summary: t.summary, department: t.department, createdAt: t.createdAt, slaDueAt: t.slaDueAt, supporterCount: t.supporters.length,
    supported: !!me && t.supporters.includes(me), mine: !!me && t.citizenHash === me, emergency: t.emergency, seed: !!t.seed, synthetic: !!t.synthetic, 
  };
}
export function ownerView(t: Ranked, me: string) {
  return { ...publicView(t, me), citizenSummary: t.citizenSummary, hasPhoto: !!t.media.image, hasLocation: !!t.geo, transcript: t.transcript, language: t.language, lifecycle: t.lifecycle.map((l) => ({ state: l.state, at: l.at })), objectUntil: t.status === "Resolved" ? objectionDeadline(t) : undefined, updates: t.updates, verification: t.verification?.verdict };
}

/** Top clusters by priority for Ward Pulse and the voice agents. */
export function topClusters(tickets: Ticket[], ward?: string, me?: string, limit = 10) {
  const ranked = rank(tickets).filter((t) => t.status !== "Resolved" && t.status !== "Closed" && (!ward || t.ward === ward));
  const seen = new Map<string, Ranked>();
  for (const t of ranked) { const best = seen.get(t.clusterKey); if (!best || t.severity > best.severity) seen.set(t.clusterKey, t); }
  // A card stands for every report of the same issue, so it may carry a photo any one of those reporters chose to show.
  const photo = new Map<string, Ticket>();
  for (const t of ranked) if (t.publicPhoto && t.media.image) { const p = photo.get(t.clusterKey); if (!p || t.createdAt > p.createdAt) photo.set(t.clusterKey, t); }
  return [...seen.values()].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, limit).map((t) => ({ ...publicView(t, me), photoId: photo.get(t.clusterKey)?.id }));
}

/** The light row the officer queue and search return; detail is fetched per ticket. */
export const queueRow = (t: Ranked) => ({ id: t.id, type: t.type, subCategory: t.subCategory, ward: t.ward, clusterKey: t.clusterKey, severity: t.severity, frequency: t.frequency, priorityScore: t.priorityScore, status: t.status, department: t.department, summary: t.summary.slice(0, 140), emergency: t.emergency, objections: t.objections || 0, createdAt: t.createdAt, updatedAt: t.updatedAt, seed: t.seed, synthetic: t.synthetic });
