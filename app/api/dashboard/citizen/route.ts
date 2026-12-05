import { citizenHash } from "@/lib/auth";
import { fail, json, rateLimit } from "@/lib/http";
import { rank } from "@/lib/priority";
import { listTickets } from "@/lib/store";
import { ownerView, topClusters } from "@/lib/views";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    rateLimit(req, "pulse", 90);
    const ward = new URL(req.url).searchParams.get("ward") || undefined;
    const me = req.headers.get("x-citizen-id") ? citizenHash(req) : undefined;
    const tickets = await listTickets();
    const open = tickets.filter((t) => t.status !== "Resolved" && t.status !== "Closed").length;
    return json({
      top: topClusters(tickets, ward, me),
      mine: me ? rank(tickets).filter((t) => t.citizenHash === me).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((t) => ownerView(t, me)) : [],
      totals: { open, resolved: tickets.length - open, total: tickets.length },
    });
  } catch (e) { return fail(e); }
}
