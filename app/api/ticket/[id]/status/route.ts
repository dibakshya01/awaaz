import { officerTransition } from "@/lib/actions";
import { isDemo, requireOfficer } from "@/lib/auth";
import { field, file, readForm } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { OFFICER_STATES } from "@/lib/lifecycle";
import { HttpError } from "@/lib/store";
import type { TicketState } from "@/lib/types";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(req); requireOfficer(req); rateLimit(req, "status", 40);
    const form = await readForm(req);
    const to = field(form, "to", 20) as TicketState;
    if (!OFFICER_STATES.includes(to)) throw new HttpError(400, "Unknown state");
    const r = await officerTransition((await params).id, to, { note: field(form, "note", 400), after: await file(form, "after", "image"), override: form.get("override") === "true", demo: isDemo(req), by: isDemo(req) ? "demo officer" : "officer" });
    return json({ status: r.ticket.status, update: r.update, verification: r.ticket.verification, blocked: r.blocked });
  } catch (e) { return fail(e); }
}
