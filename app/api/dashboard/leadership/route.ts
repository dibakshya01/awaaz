import { queueRow } from "@/lib/views";
import { requireOfficer } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { isOpen, rank } from "@/lib/priority";
import { summarise } from "@/lib/stats";
import { listMetrics, listTickets } from "@/lib/store";

export const dynamic = "force-dynamic";
const ALERT_DAYS = 21;

/** The highest priorities plus everything recently filed or touched, so a new low-priority report is never hidden. */
function visible<T extends { id: string; createdAt: string; updatedAt: string }>(ranked: T[]) {
  const recent = new Set([...ranked].sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt)).slice(0, 80).map((t) => t.id));
  return ranked.filter((t, i) => i < 250 || recent.has(t.id));
}
export async function GET(req: Request) {
  try {
    requireOfficer(req);
    const [tickets, metrics] = await Promise.all([listTickets(), listMetrics()]);
    const ranked = rank(tickets);
    // A pilot ward files a handful a day at most, so "emerging" looks back three weeks, and the chip says so.
    const since = Date.now() - ALERT_DAYS * 86_400_000;
    const byCluster = new Map<string, typeof ranked>();
    for (const t of ranked) if (isOpen(t)) byCluster.set(t.clusterKey, [...(byCluster.get(t.clusterKey) || []), t]);
    const alerts = [...byCluster.values()].map((g) => ({ g, fresh: g.filter((t) => Date.parse(t.createdAt) > since).length }))
      .filter((x) => x.fresh >= 3 || x.g.some((t) => t.emergency))
      .map((x) => ({ ticketId: x.g[0].id, type: x.g[0].type, subCategory: x.g[0].subCategory, ward: x.g[0].ward, fresh: x.fresh, open: x.g.length, emergency: x.g.some((t) => t.emergency) }))
      .sort((a, b) => Number(b.emergency) - Number(a.emergency) || b.fresh - a.fresh).slice(0, 5);
    const open = tickets.filter(isOpen), late = (t: (typeof tickets)[number]) => !!t.slaDueAt && Date.parse(t.slaDueAt) < Date.now();
    const count = <T,>(rows: T[], key: (t: T) => string) => rows.reduce<Record<string, number>>((m, t) => { const k = key(t) || "unknown"; m[k] = (m[k] || 0) + 1; return m; }, {});
    const load = (key: (t: (typeof tickets)[number]) => string) => Object.entries(count(open, key)).map(([name, n]) => ({ name, open: n, overdue: open.filter((t) => key(t) === name && late(t)).length })).sort((a, b) => b.open - a.open);
    const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10));
    const filed = count(tickets, (t) => t.createdAt.slice(0, 10));
    const overview = {
      status: count(tickets, (t) => t.status), wards: load((t) => t.ward), departments: load((t) => t.department), severity: count(open, (t) => String(t.severity)),
      languages: count(tickets, (t) => t.language), channels: count(tickets, (t) => t.channel),
      grid: Object.entries(count(open, (t) => `${t.ward}|${t.type}`)).map(([k, n]) => ({ ward: k.split("|")[0], type: k.split("|")[1], open: n })),
      daily: days.map((day) => ({ day, filed: filed[day] || 0 })),
    };
    return json({
      overview, queue: visible(ranked).map(queueRow), alerts, metrics: summarise(metrics.filter((m) => !m.synthetic)), replay: summarise(metrics.filter((m) => m.synthetic)), recent: metrics.slice(0, 40),
      totals: { total: tickets.length, open: tickets.filter(isOpen).length, closed: tickets.filter((t) => t.status === "Closed").length, resolved: tickets.filter((t) => t.status === "Resolved").length, overdue: tickets.filter((t) => isOpen(t) && t.slaDueAt && Date.parse(t.slaDueAt) < Date.now()).length, synthetic: tickets.filter((t) => t.synthetic || t.seed).length },
    });
  } catch (e) { return fail(e); }
}
