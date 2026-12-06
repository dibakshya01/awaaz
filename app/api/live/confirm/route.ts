import { citizenHash, isDemo, requireOfficer, session } from "@/lib/auth";
import { fail, json, rateLimit } from "@/lib/http";
import { requireInternal } from "@/lib/internal";
import { audit } from "@/lib/audit";
import { CONFIRM_REQUIRED, issueConfirmToken } from "@/lib/security/confirm";
import { resolveTenant } from "@/lib/tenant";
import { HttpError } from "@/lib/store";

/** Issue a short-lived Confirm capability after the human taps Confirm in the Live UI. */
export async function POST(req: Request) {
  try {
    requireInternal(req);
    rateLimit(req, "live-confirm", 40);
    const { role, name, args } = (await req.json()) as { role: "citizen" | "officer"; name: string; args?: Record<string, unknown> };
    if (!CONFIRM_REQUIRED.has(name)) throw new HttpError(400, "This tool does not require confirmation");
    if (role === "officer") requireOfficer(req);
    const s = session(req);
    const actor = role === "officer" ? (s?.account || "officer") : citizenHash(req);
    const tenantId = resolveTenant(s);
    const token = issueConfirmToken({ tool: name, args: args || {}, actor, tenantId });
    await audit({ action: "confirm_issue", tenantId, actor, role, resource: name, ok: true, detail: { demo: isDemo(req) } });
    return json({ token, expiresInSec: 120 });
  } catch (e) {
    return fail(e);
  }
}
