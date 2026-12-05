import type { Ticket, TicketState } from "./types";

/** After an official closes a ticket, the resident has this long to object before the closure becomes final. */
export const OBJECTION_HOURS = 48;
const WINDOW_MS = OBJECTION_HOURS * 3600_000;

export const objectionDeadline = (t: Pick<Ticket, "objectUntil" | "resolvedAt" | "updatedAt">) =>
  t.objectUntil || new Date(Date.parse(t.resolvedAt || t.updatedAt) + WINDOW_MS).toISOString();

const LINE: Record<string, string> = {
  en: `If it is not fixed, you have ${OBJECTION_HOURS} hours to object.`,
  hi: `अगर यह ठीक नहीं हुआ है, तो आपके पास आपत्ति करने के लिए ${OBJECTION_HOURS} घंटे हैं।`,
  bn: `ঠিক না হয়ে থাকলে, আপত্তি জানানোর জন্য আপনার হাতে ${OBJECTION_HOURS} ঘণ্টা আছে।`,
  ta: `சரியாகவில்லை என்றால், ஆட்சேபிக்க உங்களுக்கு ${OBJECTION_HOURS} மணி நேரம் உள்ளது.`,
  mr: `दुरुस्ती झाली नसल्यास, हरकत नोंदवण्यासाठी तुमच्याकडे ${OBJECTION_HOURS} तास आहेत.`,
};
/** Added by the server to every closure message, so it never depends on a model remembering to say it. */
export const objectionLine = (lang: string) => LINE[lang] || LINE.en;

/** "Resolved" means closed by the official and still open to objection. Once the window lapses it is Closed. */
export function settle<T extends Ticket>(t: T, now = Date.now()): T {
  if (t.status !== "Resolved") return t;
  const until = objectionDeadline(t);
  if (!(Date.parse(until) <= now)) return t;
  return { ...t, status: "Closed", emergency: false, lifecycle: [...(t.lifecycle || []), { state: "Closed", at: until, by: "auto", note: `No objection within ${OBJECTION_HOURS} hours` }] };
}

export const TRANSITIONS: Record<TicketState, TicketState[]> = {
  New: ["Routed"],
  Routed: ["InProgress"],
  InProgress: ["Resolved"],
  Resolved: ["Closed", "InProgress"], // InProgress = resident objected (or the official reopened); Closed = window lapsed
  Closed: [],
};
export const canTransition = (from: TicketState, to: TicketState) => TRANSITIONS[from]?.includes(to) ?? false;
/** Closed is absent: an official closes by moving to Resolved; it becomes final on its own after the objection window. */
export const OFFICER_STATES: TicketState[] = ["Routed", "InProgress", "Resolved"];
export const STATE_LABEL: Record<TicketState, string> = { New: "New", Routed: "Routed", InProgress: "In progress", Resolved: "Closed · open to objection", Closed: "Closed" };
