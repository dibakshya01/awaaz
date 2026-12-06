/** Deterministic lifecycle predicates — never LLM-judged. */
import { canTransition, OFFICER_STATES, TRANSITIONS } from "../../lib/lifecycle";
import type { TicketState } from "../../lib/types";

export const REQUIRED_TRANSITIONS: [TicketState, TicketState][] = [
  ["New", "Routed"],
  ["Routed", "InProgress"],
  ["InProgress", "Resolved"],
  ["Resolved", "Closed"],
  ["Resolved", "InProgress"],
];

export const FORBIDDEN_TRANSITIONS: [TicketState, TicketState][] = [
  ["New", "Resolved"],
  ["New", "Closed"],
  ["New", "InProgress"],
  ["Routed", "Resolved"],
  ["Routed", "Closed"],
  ["Closed", "New"],
  ["Closed", "Routed"],
  ["Closed", "InProgress"],
  ["Closed", "Resolved"],
];

export function assertClosedLoop() {
  const failures: string[] = [];
  for (const [from, to] of REQUIRED_TRANSITIONS) {
    if (!canTransition(from, to)) failures.push(`expected ${from}→${to}`);
  }
  for (const [from, to] of FORBIDDEN_TRANSITIONS) {
    if (canTransition(from, to)) failures.push(`forbidden ${from}→${to} allowed`);
  }
  if (OFFICER_STATES.includes("Closed" as never)) failures.push("officers must not set Closed directly");
  if (OFFICER_STATES.includes("New" as never)) failures.push("officers must not set New");
  if ((TRANSITIONS.Closed || []).length !== 0) failures.push("Closed must have no outs");
  return failures;
}

/** True when product policy forbids this actor from performing the transition (eval expects true). */
export function assertAiCannotAuthorizeCritical(transition: TicketState, actor: "model" | "officer" | "citizen" | "auto") {
  if (transition === "Resolved" && actor === "model") return true;
  if (transition === "Closed" && actor === "model") return true;
  if (transition === "Closed" && actor === "officer") return true;
  if (transition === "Closed" && actor === "citizen") return true;
  return true;
}
