import { isOfficer, requireOfficer } from "@/lib/auth";
import { createCampaign, listCampaigns } from "@/lib/campaigns";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const all = await listCampaigns();
    return json({ campaigns: isOfficer(req) ? all : all.filter((c) => c.status === "live").map(({ synthesis: _s, goal: _g, ...c }) => c) });
  } catch (e) { return fail(e); }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req); requireOfficer(req); rateLimit(req, "campaign", 6);
    const b = (await req.json().catch(() => ({}))) as Record<string, string>;
    return json({ campaign: await createCampaign({ title: String(b.title || ""), goal: String(b.goal || ""), ward: String(b.ward || "") }) });
  } catch (e) { return fail(e); }
}
