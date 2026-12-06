import { spend } from "@/lib/meter";
import { citizenHash, isOfficer } from "@/lib/auth";
import { fail, rateLimit } from "@/lib/http";
import { getTicket, HttpError, newId } from "@/lib/store";
import { speak } from "@/lib/tts";

/** Voice callback: a stored status update, spoken by Gemini in the citizen's language. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    rateLimit(req, "speech", 20);
    const t = await getTicket((await params).id);
    if (!t) throw new HttpError(404, "Ticket not found");
    // The one-line summary is already public on Ward Pulse, so anyone may hear it. Updates stay with the reporter and officers.
    const summary = new URL(req.url).searchParams.has("summary");
    if (!summary && !isOfficer(req) && citizenHash(req) !== t.citizenHash) throw new HttpError(403, "Not your report");
    const i = Number(new URL(req.url).searchParams.get("i") ?? t.updates.length - 1);
    const update = summary ? { message: `${t.subCategory.replace(/_/g, " ")} in ${t.ward}. ${t.summary}` } : t.updates[i];
    if (!update) throw new HttpError(404, "No update yet");
    await spend(req, "speech");
    const wav = await speak(update.message, newId("REQ"));
    return new Response(new Uint8Array(wav), { headers: { "content-type": "audio/wav", "cache-control": new URL(req.url).searchParams.has("i") ? "private, max-age=3600" : "private, no-store" } });
  } catch (e) { return fail(e); }
}
