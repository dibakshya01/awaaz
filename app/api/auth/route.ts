import { smtpOn } from "@/lib/mailer";
import { hasPass } from "@/lib/pass";
import { readJson } from "@/lib/form";
import { googleLogin, login, register } from "@/lib/accounts";
import { deviceHash, session } from "@/lib/auth";
import { config } from "@/lib/config";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { issueSession, sessionCookie, TTL_S, type Role, type Session } from "@/lib/session";
import { DEFAULT_TENANT } from "@/lib/tenant";
import { HttpError } from "@/lib/store";

export const dynamic = "force-dynamic";
const view = (s: Omit<Session, "exp"> | null) => (s ? { role: s.role, name: s.name, org: s.org, demo: s.account === "demo" } : null);

export const GET = (req: Request) => json({ user: view(session(req)), demoOfficer: config.showDemoPasscode && hasPass(req), pass: !!config.judgePass && hasPass(req), gated: !!config.judgePass, emailsYou: !!config.judgePass && hasPass(req) && smtpOn(), googleClientId: config.googleClientId || null });

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const b = await readJson<Record<string, unknown>>(req);
    const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string) : "");
    const action = s("action"), role: Role = s("role") === "officer" ? "officer" : "citizen";
    rateLimit(req, action === "demo" ? "demo" : "auth", action === "demo" ? 20 : 8);
    const device = (() => { try { return deviceHash(req); } catch { return undefined; } })();
    let who: Omit<Session, "exp">;
    if (action === "register") who = await register({ role, email: s("email"), password: s("password"), name: s("name"), org: s("org"), activation: s("activation") }, device);
    else if (action === "login") who = await login(role, s("email"), s("password"));
    else if (action === "google") who = await googleLogin(role, s("credential"), device);
    else if (action === "demo") {
      if (role === "officer" && !(config.showDemoPasscode && hasPass(req))) throw new HttpError(403, "The demo Control Room needs the reviewer access link or code");
      who = { role, account: "demo", citizen: role === "citizen" ? deviceHash(req) : "", name: role === "officer" ? "Demo officer" : "Demo citizen", org: role === "officer" ? "Pilot municipality (demo)" : "", tenantId: DEFAULT_TENANT };
    } else throw new HttpError(400, "Unknown action");
    who = { ...who, tenantId: who.tenantId || DEFAULT_TENANT };
    const ttl = who.account === "demo" ? 2 * 3600 : TTL_S;
    return json({ user: view(who) }, 200, { "set-cookie": sessionCookie(issueSession(who, undefined, undefined, ttl), ttl) });
  } catch (e) { return fail(e); }
}
export async function DELETE(req: Request) {
  try { sameOrigin(req); return json({ user: null }, 200, { "set-cookie": sessionCookie("", 0) }); } catch (e) { return fail(e); }
}
