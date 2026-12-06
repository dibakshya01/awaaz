/** Server-derived tenant context. Never trust client-supplied tenant IDs. */
import type { Session } from "./session";
import { HttpError } from "./store";

export const DEFAULT_TENANT = process.env.DEFAULT_TENANT_ID?.trim() || "pilot";

export function tenantFromSession(s: Session | null | undefined): string {
  return (s?.tenantId && /^[a-z0-9_-]{2,40}$/i.test(s.tenantId) ? s.tenantId : DEFAULT_TENANT).toLowerCase();
}

/** Resolve tenant for a request: session first, else default pilot. Client headers/body are ignored. */
export function resolveTenant(session: Session | null | undefined): string {
  return tenantFromSession(session);
}

export function mediaPath(tenantId: string, ticketId: string, name: string) {
  return `${tenantId}/${ticketId}/${name}`;
}

/** Cross-tenant access returns 404 (not 403) to avoid ticket id oracle. */
export function assertSameTenant(resourceTenant: string | undefined, actorTenant: string) {
  const t = (resourceTenant || DEFAULT_TENANT).toLowerCase();
  if (t !== actorTenant.toLowerCase()) throw new HttpError(404, "Ticket not found");
}
