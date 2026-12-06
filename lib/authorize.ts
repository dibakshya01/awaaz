/** Centralized authorization. LLM output never grants access. */
import { audit } from "./audit";
import { isOfficer, session as readReqSession } from "./auth";
import { resolveTenant } from "./tenant";
import { HttpError } from "./store";
import type { Session } from "./session";
import type { Ticket } from "./types";

export type Action =
  | "ticket.read"
  | "ticket.transition"
  | "ticket.media"
  | "dashboard.officer"
  | "campaign.mutate"
  | "knowledge.mutate"
  | "audit.read"
  | "metrics.read";

export interface Actor {
  session: Session | null;
  tenantId: string;
  citizenHash?: string;
  staff: boolean;
}

export function actorFromRequest(req: Request, citizenHash?: string): Actor {
  const s = readReqSession(req);
  return {
    session: s,
    tenantId: resolveTenant(s),
    citizenHash,
    staff: isOfficer(req),
  };
}

function staffRoles(role: string | undefined) {
  return role === "officer" || role === "supervisor" || role === "admin";
}

export async function assertCan(actor: Actor, action: Action, resource?: { ticket?: Ticket; tenantId?: string }) {
  const deny = async (msg: string) => {
    await audit({ action: "authz_deny", tenantId: actor.tenantId, actor: actor.session?.account || actor.citizenHash || "anon", role: actor.session?.role, resource: action, detail: { msg }, ok: false });
    throw new HttpError(401, msg);
  };

  const resourceTenant = resource?.ticket?.tenantId || resource?.tenantId;
  if (resourceTenant && resourceTenant !== actor.tenantId) {
    await audit({ action: "tenant_mismatch", tenantId: actor.tenantId, actor: actor.session?.account || "anon", resource: resource?.ticket?.id, ok: false });
    throw new HttpError(404, "Ticket not found");
  }

  switch (action) {
    case "dashboard.officer":
    case "metrics.read":
    case "campaign.mutate":
    case "knowledge.mutate":
    case "ticket.transition":
      if (!actor.staff || !staffRoles(actor.session?.role || (actor.staff ? "officer" : undefined))) await deny("Officer access required");
      break;
    case "audit.read":
      if (actor.session?.role !== "admin" && actor.session?.role !== "auditor" && actor.session?.role !== "supervisor" && !actor.staff) await deny("Auditor access required");
      break;
    case "ticket.read":
    case "ticket.media": {
      if (actor.staff) break;
      const t = resource?.ticket;
      if (!t || !actor.citizenHash || t.citizenHash !== actor.citizenHash) await deny("Not authorized for this ticket");
      break;
    }
    default:
      await deny("Unknown action");
  }
  // Allows are not audited on every read (volume); denials and critical transitions are.
}
