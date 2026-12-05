import { fail, json } from "@/lib/http";
import { requireInternal } from "@/lib/internal";
import { addUsage, emptyUsage, recordCall } from "@/lib/gemini";
import { config } from "@/lib/config";
import { newId } from "@/lib/store";

export async function POST(req: Request) {
  try {
    requireInternal(req);
    const b = (await req.json()) as { session: string; latencyMs: number; durationMs: number; usage: unknown };
    await recordCall({ requestId: b.session || newId("LV"), step: "live_turn", model: config.liveModel, location: config.liveLocation, usage: addUsage(emptyUsage(), b.usage), llmMs: b.latencyMs, ttftMs: b.latencyMs, e2eMs: b.durationMs });
    return json({ ok: true });
  } catch (e) { return fail(e); }
}
