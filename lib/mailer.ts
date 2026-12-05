import nodemailer from "nodemailer";
import { config } from "./config";

export const smtpOn = () => !!(config.smtpUser && config.smtpPassword);
/** Who may be mailed: approved inboxes always; anyone only if switched on, or a reviewer's own address when our mailbox can reach it. */
export const mayEmail = (email: string, reviewer: boolean) => config.emailOpen || config.emailAllow.includes(email.toLowerCase()) || (reviewer && smtpOn());

export async function sendMail(to: string, subject: string, html: string) {
  if (smtpOn()) {
    const t = nodemailer.createTransport({ host: config.smtpHost, port: config.smtpPort, secure: config.smtpPort === 465, auth: { user: config.smtpUser, pass: config.smtpPassword }, connectionTimeout: 6000, socketTimeout: 8000 });
    await t.sendMail({ from: { name: "Awaaz (prototype)", address: config.smtpUser }, to: [{ name: "", address: to }], subject, html });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${config.resendKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: config.emailFrom, to: [to], subject, html }),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`resend ${res.status}`);
}
