/** Immutable audit events for authorization and critical workflow changes. */
import { db } from "./store";

export type AuditAction =
  | "authz_deny"
  | "authz_allow"
  | "ticket_transition"
  | "tool_exec"
  | "confirm_issue"
  | "confirm_use"
  | "confirm_reject"
  | "media_access"
  | "tenant_mismatch";

export interface AuditEvent {
  at: string;
  action: AuditAction;
  tenantId: string;
  actor: string;
  role?: string;
  resource?: string;
  detail?: Record<string, unknown>;
  ok: boolean;
}

export async function audit(ev: Omit<AuditEvent, "at">) {
  const row: AuditEvent = { ...ev, at: new Date().toISOString() };
  console.log(JSON.stringify({ severity: "INFO", message: "audit", ...row }));
  try {
    await db().collection("audit").add(row);
  } catch (e) {
    console.error("audit_write_failed", (e as Error).message);
  }
}
