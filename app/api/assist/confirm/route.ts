import { CONFIRM, sayResult } from "@/lib/assist";
import { citizenHash, isDemo, isOfficer } from "@/lib/auth";
import { readJson } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { foundLine } from "@/lib/geo";
import { hasPass } from "@/lib/pass";
import { runTool } from "@/lib/livetools";
import { HttpError, newId } from "@/lib/store";
import { speak } from "@/lib/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The person tapped Confirm. The action runs under their own role, never a role the page claims. */
export async function POST(req: Request) {
  try {
    sameOrigin(req); rateLimit(req, "assist-confirm", 20);
    const b = await readJson<{ name?: string; args?: Record<string, unknown>; lang?: string; mode?: string; lat?: number | string; lng?: number | string }>(req);
    const name = String(b.name || "");
    if (!CONFIRM.has(name)) throw new HttpError(400, "That action does not need confirming");
    const role = b.mode === "officer" && isOfficer(req) ? "officer" as const : "citizen" as const;
    const me = role === "officer" ? "officer" : citizenHash(req);
    const found = role === "citizen" ? foundLine(b.lat, b.lng) : null;
    const requestId = newId("REQ");
    let result: unknown;
    try { result = await runTool(role, name, b.args && typeof b.args === "object" ? b.args : {}, me, isDemo(req), hasPass(req), found ? { geo: found.geo, ward: found.ward } : {}); }
    catch (e) { if (!(e instanceof HttpError)) throw e; result = { error: e.message }; }
    const reply = await sayResult({ lang: String(b.lang || "").slice(0, 4), name, result, requestId });
    const wav = await speak(reply, requestId).catch(() => null);
    return json({ reply, result, audio: wav ? wav.toString("base64") : undefined });
  } catch (e) { return fail(e); }
}
