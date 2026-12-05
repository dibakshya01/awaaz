import { spend } from "@/lib/meter";
import { requireOfficer } from "@/lib/auth";
import { getCampaign } from "@/lib/campaigns";
import { fail, rateLimit } from "@/lib/http";
import { HttpError, newId } from "@/lib/store";
import { speak } from "@/lib/tts";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    rateLimit(req, "speech", 30);
    const q = new URL(req.url).searchParams;
    const c = await getCampaign((await params).id);
    let text: string | undefined;
    if (q.get("briefing")) { requireOfficer(req); text = c.synthesis?.briefing; }
    else text = c.questions[(q.get("lang") as "en" | "hi" | "bn") || "en"];
    if (!text) throw new HttpError(404, "Nothing to say yet");
    await spend(req, "speech");
    const wav = await speak(text, newId("REQ"));
    return new Response(new Uint8Array(wav), { headers: { "content-type": "audio/wav", "cache-control": "private, max-age=3600" } });
  } catch (e) { return fail(e); }
}
