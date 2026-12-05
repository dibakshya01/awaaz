import type { Ticket } from "./types";

export const WINDOW_DAYS = 30;

export const clusterKey = (type: string, subCategory: string, ward: string) =>
  [type, subCategory, ward].map((s) => s.trim().toLowerCase().replace(/\s+/g, "-")).join("|");

/** priorityScore = severity x log(1 + frequency), natural log. */
export const priorityScore = (severity: number, frequency: number) =>
  Math.round(severity * Math.log(1 + Math.max(0, frequency)) * 100) / 100;

export const isOpen = (t: Pick<Ticket, "status">) => t.status !== "Resolved" && t.status !== "Closed";

type Rankable = Pick<Ticket, "clusterKey" | "status" | "createdAt" | "severity" | "supporters"> & { citizenHash?: string };

/**
 * Frequency = distinct people behind a cluster: reporters of open tickets inside the window, plus
 * "me too" supporters of any open ticket. Filing twice, or filing and supporting, counts once.
 */
export function clusterFrequency(tickets: Rankable[], now = Date.now()): Map<string, number> {
  const cutoff = now - WINDOW_DAYS * 86_400_000;
  const people = new Map<string, Set<unknown>>();
  for (const t of tickets) {
    if (!isOpen(t)) continue;
    const set = people.get(t.clusterKey) ?? new Set<unknown>();
    if (Date.parse(t.createdAt) >= cutoff) set.add(t.citizenHash || t);
    for (const s of t.supporters ?? []) set.add(s);
    if (set.size) people.set(t.clusterKey, set);
  }
  return new Map([...people].map(([k, v]) => [k, v.size]));
}

export function rank<T extends Rankable>(tickets: T[], now = Date.now()): (T & { frequency: number; priorityScore: number })[] {
  const freq = clusterFrequency(tickets, now);
  return tickets
    .map((t) => {
      const frequency = isOpen(t) ? freq.get(t.clusterKey) || 1 : 0;
      return { ...t, frequency, priorityScore: priorityScore(t.severity, frequency) };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
