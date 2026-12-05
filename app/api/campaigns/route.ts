import { readJson } from "@/lib/form";
import { isDemo, isOfficer, requireOfficer } from "@/lib/auth";
import { HttpError, takeDailySlot } from "@/lib/store";
import { createCampaign, listCampaigns } from "@/lib/campaigns";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    rateLimit(req, "campaigns", 90);
    const all = await listCampaigns();
    return json({ campaigns: isOfficer(req) ? all : all.filter((c) => c.status === "live").map(({ synthesis: _s, goal: _g, ...c }) => c) });
  } catch (e) { return fail(e); }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req); requireOfficer(req); rateLimit(req, "campaign", 6);
    if (!(await takeDailySlot("officer"))) throw new HttpError(429, "Daily demo limit reached");
    const b = await readJson<Record<string, string>>(req);
    return json({ campaign: await createCampaign({ title: String(b.title || ""), goal: String(b.goal || ""), ward: String(b.ward || ""), demo: isDemo(req) }) });
  } catch (e) { return fail(e); }
}
