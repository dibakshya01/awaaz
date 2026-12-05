import { support } from "@/lib/actions";
import { citizenHash } from "@/lib/auth";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(req); rateLimit(req, "support", 10);
    const t = await support((await params).id, citizenHash(req));
    return json({ supporters: t.supporters.length });
  } catch (e) { return fail(e); }
}
