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
    return json({
      queue: visible(ranked).map(queueRow), alerts, metrics: summarise(metrics.filter((m) => !m.synthetic)), replay: summarise(metrics.filter((m) => m.synthetic)), recent: metrics.slice(0, 40),
      totals: { total: tickets.length, open: tickets.filter(isOpen).length, closed: tickets.filter((t) => t.status === "Closed").length, resolved: tickets.filter((t) => t.status === "Resolved").length, overdue: tickets.filter((t) => isOpen(t) && t.slaDueAt && Date.parse(t.slaDueAt) < Date.now()).length, synthetic: tickets.filter((t) => t.synthetic || t.seed).length },
    });
  } catch (e) { return fail(e); }
}
