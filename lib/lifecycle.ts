import type { TicketState } from "./types";

export const TRANSITIONS: Record<TicketState, TicketState[]> = {
  New: ["Routed"],
  Routed: ["InProgress"],
  InProgress: ["Resolved"],
  Resolved: ["Closed", "InProgress"], // InProgress = citizen says it is not fixed
  Closed: [],
};
export const canTransition = (from: TicketState, to: TicketState) => TRANSITIONS[from]?.includes(to) ?? false;
/** Closed is deliberately absent: only the citizen's confirmation closes a ticket. */
export const OFFICER_STATES: TicketState[] = ["Routed", "InProgress", "Resolved"];
export const STATE_LABEL: Record<TicketState, string> = { New: "New", Routed: "Routed", InProgress: "In progress", Resolved: "Resolved", Closed: "Closed" };
