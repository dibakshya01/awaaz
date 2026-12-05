import { citizenHash } from "@/lib/auth";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { petitionView, sign } from "@/lib/petitions";
import { HttpError } from "@/lib/store";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };
const slugOf = async (p: P) => { const s = (await p.params).slug; if (!s || s.length > 80 || s.includes("/")) throw new HttpError(404, "Petition not found"); return s; };
export async function GET(req: Request, p: P) {
  try { rateLimit(req, "petition-read", 60); return json(await petitionView(await slugOf(p), req.headers.get("x-citizen-id") ? citizenHash(req) : undefined)); } catch (e) { return fail(e); }
}
export async function POST(req: Request, p: P) {
  try { sameOrigin(req); rateLimit(req, "petition-sign", 6); return json(await sign(await slugOf(p), citizenHash(req))); } catch (e) { return fail(e); }
}
