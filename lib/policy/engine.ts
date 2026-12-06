/** Deterministic policy engine. Gemini/ADK recommendations never grant AuthZ. */
import { canTransition, OFFICER_STATES } from "../lifecycle";
import { CONFIRM_REQUIRED } from "../security/confirm";
import type { Ticket, TicketState } from "../types";
import { HttpError } from "../store";

export type PolicyDecision = { allow: boolean; reason: string };

export function policyTransition(ticket: Ticket, to: TicketState, actor: "officer" | "citizen" | "model" | "auto"): PolicyDecision {
  if (actor === "model") return { allow: false, reason: "Models cannot authorize ticket transitions" };
  if (to === "Closed" && actor !== "auto") return { allow: false, reason: "Only the objection window auto-close may set Closed" };
  if (actor === "officer" && !OFFICER_STATES.includes(to)) return { allow: false, reason: "Officers may only set Routed, In progress, or Resolved" };
  if (actor === "citizen") return { allow: false, reason: "Citizens use object/support actions, not arbitrary transitions" };
  if (!canTransition(ticket.status, to)) return { allow: false, reason: `Illegal transition ${ticket.status}→${to}` };
  return { allow: true, reason: "ok" };
}

export function assertPolicyTransition(ticket: Ticket, to: TicketState, actor: "officer" | "citizen" | "model" | "auto") {
  const d = policyTransition(ticket, to, actor);
  if (!d.allow) throw new HttpError(403, d.reason);
}

export function policyTool(name: string, role: "citizen" | "officer"): PolicyDecision {
  if (role === "citizen" && ["move_ticket", "start_campaign", "add_document", "update_document", "operations_metrics"].includes(name)) {
    return { allow: false, reason: "Citizen cannot invoke officer tools" };
  }
  if (role === "officer" && ["file_report", "me_too", "object_to_closure", "answer_campaign"].includes(name)) {
    // Officers may use citizen tools when switched — allow read-ish; file_report ok for demo
  }
  return { allow: true, reason: "ok" };
}

export function toolRequiresConfirm(name: string) {
  return CONFIRM_REQUIRED.has(name);
}

/** Same-bytes before/after must never be accepted as proof without override path. */
export function identicalMediaForbidden(before: Buffer | undefined, after: Buffer): PolicyDecision {
  if (before && before.equals(after)) return { allow: false, reason: "After photo is identical to the before photo" };
  return { allow: true, reason: "ok" };
}
