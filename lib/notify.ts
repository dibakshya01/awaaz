import { config } from "./config";
import { db } from "./store";
import type { CitizenUpdate, Ticket } from "./types";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Contact details live apart from tickets and are never returned by any API. */
export const saveContact = (ticketId: string, email: string) => db().collection("contacts").doc(ticketId).set({ email, createdAt: new Date().toISOString() });
export const validEmail = (s: string) => s.length <= 120 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s);

const SKIP = new Error("email skipped");

export async function sendCallback(t: Ticket, message: string): Promise<CitizenUpdate> {
  const update: CitizenUpdate = { at: new Date().toISOString(), message, channel: "onscreen", delivery: "shown", state: t.status };
  if (t.hasContact && config.resendKey) {
    update.channel = "email";
    try {
      const email = (await db().collection("contacts").doc(t.id).get()).data()?.email as string | undefined;
      if (!email) throw new Error("no contact on file");
      // The address is unverified, so in the pilot only approved inboxes are mailed, a few times per ticket.
      if (!config.emailOpen && !config.emailAllow.includes(email.toLowerCase())) { update.channel = "onscreen"; update.delivery = "shown"; throw SKIP; }
      if (t.updates.filter((u) => u.channel === "email").length >= 6) { update.channel = "onscreen"; update.delivery = "shown"; throw SKIP; }
      const link = config.publicUrl ? `<p><a href="${config.publicUrl}/pulse">Hear this update, or object if it is not fixed</a></p>` : "";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${config.resendKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from: config.emailFrom, to: [email], subject: `Awaaz ${t.id}: ${t.status}`, html: `<p>${escapeHtml(message)}</p>${link}` }),
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) throw new Error(`resend ${res.status}`);
      update.delivery = "sent";
    } catch (e) {
      if (e !== SKIP) { console.error("email_failed", (e as Error).message); update.delivery = "failed"; }
    }
  }
  await db().collection("notifications").add({ ticketId: t.id, grievanceId: t.grievanceId, channel: update.channel, status: update.delivery, sentAt: update.at });
  return update;
}
