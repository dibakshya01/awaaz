import { isDemo, requireOfficer } from "@/lib/auth";
import { readJson } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { addDoc, amendDoc, listDocs, removeDoc } from "@/lib/knowledge";
import { HttpError } from "@/lib/store";

export const dynamic = "force-dynamic";
const guard = (req: Request) => { requireOfficer(req); sameOrigin(req); rateLimit(req, "knowledge", 12); return isDemo(req) ? "demo officer" : "officer"; };

export async function GET(req: Request) {
  try { requireOfficer(req); return json({ docs: await listDocs() }); } catch (e) { return fail(e); }
}
export async function POST(req: Request) {
  try { const by = guard(req); const b = await readJson<{ title?: string; kind?: string; body?: string; department?: string }>(req); return json({ doc: await addDoc({ title: String(b.title || ""), kind: String(b.kind || ""), body: String(b.body || ""), department: String(b.department || ""), by }) }); } catch (e) { return fail(e); }
}
export async function PATCH(req: Request) {
  try { const by = guard(req); const b = await readJson<{ id?: string; change?: string }>(req); return json({ doc: await amendDoc(String(b.id || ""), String(b.change || ""), by) }); } catch (e) { return fail(e); }
}
export async function DELETE(req: Request) {
  try { guard(req); const id = new URL(req.url).searchParams.get("id") || ""; if (!/^KB-[A-Za-z0-9-]{3,40}$/.test(id)) throw new HttpError(400, "Unknown document"); await removeDoc(id); return json({ ok: true }); } catch (e) { return fail(e); }
}
