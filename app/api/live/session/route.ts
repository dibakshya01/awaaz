import { spend } from "@/lib/meter";
import { citizenHash, requireOfficer } from "@/lib/auth";
import { config } from "@/lib/config";
import { fail, json, rateLimit } from "@/lib/http";
import { requireInternal } from "@/lib/internal";
import { foundLine } from "@/lib/geo";
import { declarations, systemInstruction, type Role } from "@/lib/livetools";
import { HttpError } from "@/lib/store";

export async function POST(req: Request) {
  try {
    requireInternal(req);
    const { role, language, agent, lat, lng } = (await req.json()) as { role: Role; language: string; agent?: string; lat?: number; lng?: number };
    if (role === "officer") requireOfficer(req); else citizenHash(req);
    rateLimit(req, "live-day", 40, 86_400_000);
    await spend(req, "live");
    return json({ project: config.project, location: config.liveLocation, model: config.liveModel, system: systemInstruction(role === "officer" ? "officer" : "citizen", language, agent, foundLine(lat, lng)?.line), tools: declarations[role === "officer" ? "officer" : "citizen"] });
  } catch (e) { return fail(e); }
}
