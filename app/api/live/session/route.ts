import { citizenHash, requireOfficer } from "@/lib/auth";
import { config } from "@/lib/config";
import { fail, json, rateLimit } from "@/lib/http";
import { requireInternal } from "@/lib/internal";
import { declarations, systemInstruction, type Role } from "@/lib/livetools";
import { takeDailySlot, HttpError } from "@/lib/store";

export async function POST(req: Request) {
  try {
    requireInternal(req);
    const { role, language } = (await req.json()) as { role: Role; language: string };
    if (role === "officer") requireOfficer(req); else citizenHash(req);
    rateLimit(req, "live-day", 40, 86_400_000);
    if (!(await takeDailySlot("live"))) throw new HttpError(429, "The demo has reached today's limit");
    return json({ project: config.project, location: config.liveLocation, model: config.liveModel, system: systemInstruction(role === "officer" ? "officer" : "citizen", language), tools: declarations[role === "officer" ? "officer" : "citizen"] });
  } catch (e) { return fail(e); }
}
