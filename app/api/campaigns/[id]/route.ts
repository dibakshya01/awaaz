import { readJson } from "@/lib/form";
import { isDemo, requireOfficer } from "@/lib/auth";
import { HttpError, takeDailySlot } from "@/lib/store";
import { getCampaign, listResponses, synthesise } from "@/lib/campaigns";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { db } from "@/lib/store";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }> };
export async function GET(req: Request, { params }: P) {
  try {
    requireOfficer(req);
    const { id } = await params;
    const [campaign, responses] = await Promise.all([getCampaign(id), listResponses(id)]);
    return json({ campaign, responses: responses.slice(0, 60).map(({ citizenHash: _c, ...r }) => r) });
  } catch (e) { return fail(e); }
}
/** { action: "synthesise" | "close" } */
export async function POST(req: Request, { params }: P) {
  try {
    sameOrigin(req); requireOfficer(req); rateLimit(req, "synth", 12);
    const { id } = await params;
    const { action } = await readJson<{ action?: string }>(req);
    if (action === "close") { const c = await getCampaign(id); if (isDemo(req) && !c.demo) throw new HttpError(403, "Demo officers can only close campaigns launched in the demo"); await db().collection("campaigns").doc(id).set({ status: "closed" }, { merge: true }); return json({ status: "closed" }); }
    if (!(await takeDailySlot("officer"))) throw new HttpError(429, "Daily demo limit reached");
    return json({ synthesis: await synthesise(id) });
  } catch (e) { return fail(e); }
}
