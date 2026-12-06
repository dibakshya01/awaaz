import { requireOfficer } from "@/lib/auth";
import { actorFromRequest, assertCan } from "@/lib/authorize";
import { fail, json, rateLimit } from "@/lib/http";
import { isOpen, rank } from "@/lib/priority";
import { listTickets } from "@/lib/store";
import { resolveTenant } from "@/lib/tenant";
import { session } from "@/lib/auth";
import { queueRow } from "@/lib/views";

export const dynamic = "force-dynamic";
/** Search and filter tickets for the caller's tenant. state: open | all | Resolved | Closed */
export async function GET(req: Request) {
  try {
    requireOfficer(req); rateLimit(req, "search", 120);
    const actor = actorFromRequest(req);
    await assertCan(actor, "ticket.read");
    const tenantId = resolveTenant(session(req));
    const q = new URL(req.url).searchParams;
    const needle = (q.get("q") || "").trim().toLowerCase().slice(0, 80), ward = q.get("ward") || "", state = q.get("state") || "open";
    const hits = rank(await listTickets(3000, tenantId)).filter((t) => needle
      ? `${t.id} ${t.summary} ${t.subCategory.replace(/_/g, " ")} ${t.ward} ${t.department}`.toLowerCase().includes(needle)
      : (!ward || t.ward === ward) && (state === "all" || (state === "open" ? isOpen(t) : t.status === state)));
    return json({ total: hits.length, rows: hits.slice(0, 100).map(queueRow) });
  } catch (e) { return fail(e); }
}
