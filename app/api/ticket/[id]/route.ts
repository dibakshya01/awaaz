import { requireOfficer } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { rank } from "@/lib/priority";
import { getTicket, HttpError, listTickets } from "@/lib/store";
import { officerView } from "@/lib/views";

export const dynamic = "force-dynamic";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    requireOfficer(req);
    const { id } = await params;
    const t = await getTicket(id);
    if (!t) throw new HttpError(404, "Ticket not found");
    const r = rank(await listTickets()).find((x) => x.id === id);
    return json({ ticket: officerView({ ...t, frequency: r?.frequency ?? 0, priorityScore: r?.priorityScore ?? 0 }) });
  } catch (e) { return fail(e); }
}
