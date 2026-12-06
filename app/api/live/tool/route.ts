import { hasPass } from "@/lib/pass";
import { citizenHash, isDemo, requireOfficer } from "@/lib/auth";
import { fail, json, rateLimit } from "@/lib/http";
import { foundLine } from "@/lib/geo";
import { requireInternal } from "@/lib/internal";
import { runTool, type Role } from "@/lib/livetools";
import { HttpError } from "@/lib/store";

export async function POST(req: Request) {
  try {
    requireInternal(req);
    const { role, name, args, lat, lng } = (await req.json()) as { role: Role; name: string; args: Record<string, unknown>; lat?: number; lng?: number };
    const found = foundLine(lat, lng);
    if (role === "officer") requireOfficer(req);
    const me = role === "officer" ? "officer" : citizenHash(req);
    rateLimit(req, "live-tool", 30);
    try { return json({ result: await runTool(role === "officer" ? "officer" : "citizen", name, args || {}, me, isDemo(req), hasPass(req), found ? { geo: found.geo, ward: found.ward } : {}) }); }
    catch (e) { if (e instanceof HttpError) return json({ result: { error: e.message } }); throw e; }
  } catch (e) { return fail(e); }
}
