import { citizenHash } from "@/lib/auth";
import { fail, json, rateLimit } from "@/lib/http";
import { rank } from "@/lib/priority";
import { listTickets } from "@/lib/store";
import { ownerView, topClusters } from "@/lib/views";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    rateLimit(req, "pulse", 90);
    const q = new URL(req.url).searchParams, ward = q.get("ward") || undefined;
    const limit = Math.min(40, Math.max(1, Number(q.get("n")) || 10));
    const me = req.headers.get("x-citizen-id") ? citizenHash(req) : undefined;
    const tickets = await listTickets();
    const live = tickets.filter((t) => t.status !== "Resolved" && t.status !== "Closed"), open = live.length;
    // Counts only: where the open reports are and what they are about. No ticket text or identity.
    const tally = (key: (t: (typeof live)[number]) => string) => Object.entries(live.reduce<Record<string, number>>((m, t) => { const k = key(t); m[k] = (m[k] || 0) + 1; return m; }, {})).map(([name, n]) => ({ name, open: n })).sort((a, b) => b.open - a.open);
    return json({
      top: topClusters(tickets, ward, me, limit),
      mine: me ? rank(tickets).filter((t) => t.citizenHash === me).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((t) => ownerView(t, me)) : [],
      totals: { open, resolved: tickets.length - open, total: tickets.length },
      breakdown: { wards: tally((t) => t.ward), types: tally((t) => t.type) },
    });
  } catch (e) { return fail(e); }
}
