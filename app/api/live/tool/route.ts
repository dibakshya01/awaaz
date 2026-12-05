import { citizenHash, requireOfficer } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { requireInternal } from "@/lib/internal";
import { runTool, type Role } from "@/lib/livetools";
import { HttpError } from "@/lib/store";

export async function POST(req: Request) {
  try {
    requireInternal(req);
    const { role, name, args } = (await req.json()) as { role: Role; name: string; args: Record<string, unknown> };
    if (role === "officer") requireOfficer(req);
    const me = role === "officer" ? "officer" : citizenHash(req);
    try { return json({ result: await runTool(role === "officer" ? "officer" : "citizen", name, args || {}, me) }); }
    catch (e) { if (e instanceof HttpError) return json({ result: { error: e.message } }); throw e; }
  } catch (e) { return fail(e); }
}
