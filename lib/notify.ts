import { config } from "./config";
import { mayEmail, sendMail, smtpOn } from "./mailer";
import { db, takeDailySlot } from "./store";
import type { CitizenUpdate, Ticket } from "./types";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Contact details live apart from tickets and are never returned by any API. */
export const saveContact = (ticketId: string, email: string, reviewer = false) => db().collection("contacts").doc(ticketId).set({ email, reviewer, createdAt: new Date().toISOString() });
export const validEmail = (s: string) => s.length <= 120 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s);

const SKIP = new Error("email skipped");

export async function sendCallback(t: Ticket, message: string): Promise<CitizenUpdate> {
  const update: CitizenUpdate = { at: new Date().toISOString(), message, channel: "onscreen", delivery: "shown", state: t.status };
  if (t.hasContact && (smtpOn() || config.resendKey)) {
    update.channel = "email";
    try {
      const contact = (await db().collection("contacts").doc(t.id).get()).data() as { email?: string; reviewer?: boolean } | undefined;
      const email = contact?.email;
      if (!email) throw new Error("no contact on file");
      // The address is unverified, so only approved inboxes and reviewers are mailed, a few times per ticket and per day.
      if (!mayEmail(email, !!contact.reviewer) || t.updates.filter((u) => u.channel === "email").length >= 6 || !(await takeDailySlot("mail", true))) { update.channel = "onscreen"; update.delivery = "shown"; throw SKIP; }
      const link = config.publicUrl ? `<p><a href="${config.publicUrl}/pulse">Hear this update, or object if it is not fixed</a></p>` : "";
      await sendMail(email, `Awaaz ${t.id}: ${t.status === "Resolved" ? "marked closed" : t.status}`, `<p>${escapeHtml(message)}</p>${link}<p style="color:#888;font-size:12px">Sent by the Awaaz prototype because this address was entered on a report. If that was not you, ignore this message.</p>`);
      update.delivery = "sent";
    } catch (e) {
      if (e !== SKIP) { console.error("email_failed", (e as Error).message); update.delivery = "failed"; }
    }
  }
  await db().collection("notifications").add({ ticketId: t.id, grievanceId: t.grievanceId, channel: update.channel, status: update.delivery, sentAt: update.at });
  return update;
}
