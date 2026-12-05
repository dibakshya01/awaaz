/** Demo requests from municipal officials. Personal data: written here, never returned by any API. */
import { config } from "./config";
import { validEmail } from "./notify";
import { db, HttpError, newId } from "./store";

export async function saveLead(b: Record<string, unknown>) {
  const s = (k: string, n: number) => String(b[k] ?? "").trim().slice(0, n);
  const lead = { name: s("name", 60), organisation: s("organisation", 90), designation: s("designation", 60), email: s("email", 120).toLowerCase(), phone: s("phone", 20), area: s("area", 60), message: s("message", 500) };
  if (!lead.name || !lead.organisation || !lead.area) throw new HttpError(400, "Name, organisation and area are required");
  if (!validEmail(lead.email)) throw new HttpError(400, "That email address looks wrong");
  if (b.consent !== true) throw new HttpError(400, "Please agree to be contacted");
  const id = newId("LD");
  await db().collection("leads").doc(id).set({ ...lead, id, consent: true, createdAt: new Date().toISOString() });
  // Only the owner's own inbox is ever emailed from this public form, so it cannot be used to spam others.
  if (config.resendKey && config.leadInbox) {
    await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { authorization: `Bearer ${config.resendKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: config.emailFrom, to: [config.leadInbox], subject: `Awaaz demo request ${id}`, text: Object.entries(lead).map(([k, v]) => `${k}: ${v}`).join("\n") }),
      signal: AbortSignal.timeout(6000),
    }).catch((e) => console.error("lead_notify_failed", (e as Error).message));
  }
  return { id };
}
