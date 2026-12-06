import { config } from "@/lib/config";
import { hasPass } from "@/lib/pass";
import { refund, spend } from "@/lib/meter";
import { citizenHash } from "@/lib/auth";
import { field, file, readForm } from "@/lib/form";
import { fail, rateLimit, sameOrigin } from "@/lib/http";
import { intake, Need, type IntakeEvent } from "@/lib/intake";
import { validEmail } from "@/lib/notify";
import { HttpError } from "@/lib/store";
import { WARDS } from "@/lib/taxonomy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Streams NDJSON so the citizen watches understanding, redaction, ticketing and agent routing happen. */
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    rateLimit(req, "grievance", 8);
    const me = citizenHash(req);
    const form = await readForm(req);
    const email = field(form, "email", 120).trim();
    if (email && !validEmail(email)) throw new HttpError(400, "That email address looks wrong");
    const lat = Number(form.get("lat")), lng = Number(form.get("lng"));
    const input = {
      citizenHash: me, severity: Number(form.get("severity")), ward: field(form, "ward", 40), languageHint: field(form, "language", 4),
      note: field(form, "note"), email: email || undefined, geo: lat && lng ? { lat, lng } : undefined,
      audio: await file(form, "audio", "audio"), image: await file(form, "image", "image"), sharePhoto: form.get("sharePhoto") === "yes", channel: "web_voice" as const, reviewer: !!config.judgePass && hasPass(req),
    };
    if ((input.ward && !WARDS.includes(input.ward)) || !(input.severity >= 1 && input.severity <= 5)) throw new HttpError(400, input.severity >= 1 && input.severity <= 5 ? "Choose a ward" : "Severity must be 1 to 5");
    rateLimit(req, "grievance-day", 60, 86_400_000);
    await spend(req, "report");
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(ctrl) {
        let open = true;
        const send = (e: IntakeEvent | { event: "error"; message: string } | { event: "needs"; need: string; heard: string; message: string }) => { if (open) try { ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { open = false; } };
        try {
          await intake(input, (e) => {
            if (e.event === "done") { const { citizenHash: _c, media: _m, supporters: _s, ...ticket } = e.ticket; send({ ...e, ticket: ticket as never }); }
            else send(e);
          });
        } catch (e) {
          if (e instanceof Need) { await refund(req, "report"); send({ event: "needs", need: e.need, heard: e.heard, message: e.message }); }
          else { if (e instanceof HttpError && e.status === 503) await refund(req, "report").catch(() => {}); console.error("intake_failed", (e as Error).message); send({ event: "error", message: e instanceof HttpError ? e.message : "We could not process that. Please try again." }); }
        }
        if (open) ctrl.close();
      },
    });
    return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store", "x-accel-buffering": "no" } });
  } catch (e) { return fail(e); }
}
