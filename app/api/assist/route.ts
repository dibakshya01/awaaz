import { assistTurn } from "@/lib/assist";
import { citizenHash, isDemo, isOfficer } from "@/lib/auth";
import { field, file, readForm } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { spend } from "@/lib/meter";
import { hasPass } from "@/lib/pass";
import { HttpError, newId } from "@/lib/store";
import { speak } from "@/lib/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One spoken turn for the floating guide. Nothing is stored: the recording is read, answered and dropped. */
export async function POST(req: Request) {
  try {
    sameOrigin(req); rateLimit(req, "assist", 20);
    const form = await readForm(req);
    const role = field(form, "mode", 8) === "officer" && isOfficer(req) ? "officer" as const : "citizen" as const;
    const me = role === "officer" ? "officer" : citizenHash(req);
    const audio = await file(form, "audio", "audio");
    if (!audio) throw new HttpError(400, "Hold the red button and speak.");
    await spend(req, "assist");
    const requestId = newId("REQ");
    const turn = await assistTurn({ role, audio, lang: field(form, "lang", 4), where: field(form, "where", 80), last: field(form, "last", 300), lat: field(form, "lat", 12), lng: field(form, "lng", 12), me, demo: isDemo(req), reviewer: hasPass(req), requestId });
    const wav = await speak(turn.reply, requestId).catch(() => null);
    return json({ ...turn, audio: wav ? wav.toString("base64") : undefined });
  } catch (e) { return fail(e); }
}
