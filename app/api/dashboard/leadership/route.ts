import { requireOfficer } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { isOpen, rank } from "@/lib/priority";
import { summarise } from "@/lib/stats";
import { listMetrics, listTickets } from "@/lib/store";
import { officerView } from "@/lib/views";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    requireOfficer(req);
    const [tickets, metrics] = await Promise.all([listTickets(), listMetrics()]);
    const ranked = rank(tickets);
    const day = Date.now() - 86_400_000;
    const byCluster = new Map<string, typeof ranked>();
    for (const t of ranked) if (isOpen(t)) byCluster.set(t.clusterKey, [...(byCluster.get(t.clusterKey) || []), t]);
    const alerts = [...byCluster.values()].map((g) => ({ g, fresh: g.filter((t) => Date.parse(t.createdAt) > day).length }))
      .filter((x) => x.fresh >= 3 || x.g.some((t) => t.emergency))
      .map((x) => ({ ticketId: x.g[0].id, type: x.g[0].type, subCategory: x.g[0].subCategory, ward: x.g[0].ward, fresh: x.fresh, open: x.g.length, emergency: x.g.some((t) => t.emergency) }))
      .sort((a, b) => Number(b.emergency) - Number(a.emergency) || b.fresh - a.fresh).slice(0, 5);
    return json({
      queue: ranked.slice(0, 400).map(officerView), alerts, metrics: summarise(metrics.filter((m) => !m.synthetic)), replay: summarise(metrics.filter((m) => m.synthetic)), recent: metrics.slice(0, 40),
      totals: { total: tickets.length, open: tickets.filter(isOpen).length, closed: tickets.filter((t) => t.status === "Closed").length, resolved: tickets.filter((t) => t.status === "Resolved").length, overdue: tickets.filter((t) => isOpen(t) && t.slaDueAt && Date.parse(t.slaDueAt) < Date.now()).length, synthetic: tickets.filter((t) => t.synthetic || t.seed).length },
    });
  } catch (e) { return fail(e); }
}
