import { readJson } from "@/lib/form";
import { citizenObject } from "@/lib/actions";
import { citizenHash } from "@/lib/auth";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(req); rateLimit(req, "object", 10);
    const body = await readJson<{ reason?: string }>(req);
    const t = await citizenObject((await params).id, citizenHash(req), String(body.reason || ""));
    return json({ status: t.status });
  } catch (e) { return fail(e); }
}
