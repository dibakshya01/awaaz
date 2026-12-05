import { citizenHash, isOfficer } from "@/lib/auth";
import { fail, rateLimit } from "@/lib/http";
import { getTicket, HttpError, newId, takeDailySlot } from "@/lib/store";
import { speak } from "@/lib/tts";

/** Voice callback: a stored status update, spoken by Gemini in the citizen's language. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    rateLimit(req, "speech", 20);
    const t = await getTicket((await params).id);
    if (!t) throw new HttpError(404, "Ticket not found");
    if (!isOfficer(req) && citizenHash(req) !== t.citizenHash) throw new HttpError(403, "Not your report");
    const i = Number(new URL(req.url).searchParams.get("i") ?? t.updates.length - 1);
    const update = t.updates[i];
    if (!update) throw new HttpError(404, "No update yet");
    if (!(await takeDailySlot("speech"))) throw new HttpError(429, "Daily demo limit reached");
    const wav = await speak(update.message, newId("REQ"));
    return new Response(new Uint8Array(wav), { headers: { "content-type": "audio/wav", "cache-control": new URL(req.url).searchParams.has("i") ? "private, max-age=3600" : "private, no-store" } });
  } catch (e) { return fail(e); }
}
