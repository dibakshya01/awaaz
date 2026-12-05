import { citizenHash } from "@/lib/auth";
import { getCampaign, respond } from "@/lib/campaigns";
import { field, file, readForm } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { HttpError, takeDailySlot } from "@/lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(req); rateLimit(req, "respond", 8);
    const me = citizenHash(req);
    const form = await readForm(req, 6_000_000);
    const audio = await file(form, "audio", "audio");
    await getCampaign((await params).id);
    rateLimit(req, "respond-day", 40, 86_400_000);
    if (!(await takeDailySlot("campaign"))) throw new HttpError(429, "The demo has reached today's limit");
    const r = await respond((await params).id, { citizenHash: me, ward: field(form, "ward", 40), audio, text: field(form, "text") });
    return json({ transcript: r.transcript, summary: r.summary, stance: r.stance, asks: r.asks });
  } catch (e) { return fail(e); }
}
