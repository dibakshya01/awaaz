import { readJson } from "@/lib/form";
import { citizenConfirm } from "@/lib/actions";
import { citizenHash } from "@/lib/auth";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(req); rateLimit(req, "confirm", 20);
    const body = await readJson<{ fixed?: boolean }>(req);
    const t = await citizenConfirm((await params).id, citizenHash(req), body.fixed === true);
    return json({ status: t.status });
  } catch (e) { return fail(e); }
}
