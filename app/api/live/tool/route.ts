import { hasPass } from "@/lib/pass";
import { citizenHash, isDemo, requireOfficer, session } from "@/lib/auth";
import { fail, json, rateLimit } from "@/lib/http";
import { requireInternal } from "@/lib/internal";
import { audit } from "@/lib/audit";
import { CONFIRM_REQUIRED, verifyConfirmToken } from "@/lib/security/confirm";
import { resolveTenant } from "@/lib/tenant";
import { runTool, type Role } from "@/lib/livetools";
import { HttpError } from "@/lib/store";
import { policyTool } from "@/lib/policy/engine";
import { assertRegisteredTool } from "@/lib/tools/registry";

export async function POST(req: Request) {
  try {
    requireInternal(req);
    const body = (await req.json()) as { role: Role; name: string; args: Record<string, unknown>; confirmToken?: string };
    const { role, name, args, confirmToken } = body;
    assertRegisteredTool(name);
    const pol = policyTool(name, role === "officer" ? "officer" : "citizen");
    if (!pol.allow) throw new HttpError(403, pol.reason);
    if (role === "officer") requireOfficer(req);
    const s = session(req);
    const me = role === "officer" ? (s?.account || "officer") : citizenHash(req);
    const tenantId = resolveTenant(s);
    rateLimit(req, "live-tool", 30);

    if (CONFIRM_REQUIRED.has(name)) {
      try {
        verifyConfirmToken(confirmToken, { tool: name, args: args || {}, actor: me, tenantId });
        await audit({ action: "confirm_use", tenantId, actor: me, role, resource: name, ok: true });
      } catch (e) {
        await audit({ action: "confirm_reject", tenantId, actor: me, role, resource: name, ok: false, detail: { err: (e as Error).message } });
        throw e;
      }
    }

    try {
      return json({ result: await runTool(role === "officer" ? "officer" : "citizen", name, args || {}, role === "officer" ? "officer" : me, isDemo(req), hasPass(req), { tenantId }) });
    } catch (e) {
      if (e instanceof HttpError) return json({ result: { error: e.message } });
      throw e;
    }
  } catch (e) {
    return fail(e);
  }
}
