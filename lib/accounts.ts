import { createHash, randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { checkPasscode } from "./auth";
import { config } from "./config";
import { hashPassword, verifyPassword, type Role, type Session } from "./session";
import { db, HttpError } from "./store";
import { validEmail } from "./notify";

export interface Account { email: string; name: string; role: Role; org: string; citizen: string; provider: "password" | "google"; salt?: string; hash?: string; createdAt: string }
const key = (email: string, role: Role) => createHash("sha256").update(`${role}:${email.trim().toLowerCase()}`).digest("hex").slice(0, 40);
const ref = (id: string) => db().collection("accounts").doc(id);
export const toSession = (id: string, a: Account): Omit<Session, "exp"> => ({ role: a.role, account: id, citizen: a.role === "citizen" ? a.citizen : "", name: a.name, org: a.org, tenantId: (a as Account & { tenantId?: string }).tenantId || process.env.DEFAULT_TENANT_ID || "pilot" });

/** The first account created on a browser adopts its anonymous reports; later ones start clean. */
async function createAccount(id: string, a: Omit<Account, "citizen" | "createdAt">, device?: string): Promise<Account> {
  return db().runTransaction(async (tx) => {
    if ((await tx.get(ref(id))).exists) throw new HttpError(409, "An account with this email already exists. Log in instead.");
    const claim = device ? db().collection("deviceClaims").doc(device) : undefined;
    const free = claim ? !(await tx.get(claim)).exists : false;
    const citizen = a.role !== "citizen" ? "" : free && device ? device : randomBytes(16).toString("hex");
    const account: Account = { ...a, citizen, createdAt: new Date().toISOString() };
    tx.set(ref(id), account);
    if (free && claim && a.role === "citizen") tx.set(claim, { account: id });
    return account;
  });
}

export async function register(input: { role: Role; email: string; password: string; name: string; org?: string; activation?: string }, device?: string) {
  const email = input.email.trim().toLowerCase(), name = input.name.trim().slice(0, 60), org = (input.org || "").trim().slice(0, 90);
  if (!validEmail(email)) throw new HttpError(400, "That email address looks wrong");
  if (input.password.length < 8 || input.password.length > 128) throw new HttpError(400, "Use a password of 8 to 128 characters");
  if (!name) throw new HttpError(400, "Tell us your name");
  if (input.role === "officer") {
    if (!org) throw new HttpError(400, "Name your municipal organisation");
    if (!checkPasscode(input.activation || "")) throw new HttpError(403, "That activation code is not valid. Ask for a demo to get one.");
  }
  const id = key(email, input.role);
  const account = await createAccount(id, { email, name, role: input.role, org, provider: "password", ...(await hashPassword(input.password)) }, device);
  return toSession(id, account);
}

const failures = new Map<string, number[]>();
export async function login(role: Role, email: string, password: string) {
  const id = key(email, role);
  const recent = (failures.get(id) || []).filter((t) => Date.now() - t < 15 * 60_000);
  if (recent.length >= 10) throw new HttpError(429, "Too many attempts for this account. Try again later.");
  const a = (await ref(id).get()).data() as Account | undefined;
  // Same work and same message whether or not the account exists.
  const ok = await verifyPassword(password.slice(0, 128), a?.salt || "no-such-account", a?.hash || "x");
  if (!a || !ok) { if (failures.size > 2000) failures.delete(failures.keys().next().value!); failures.set(id, [...recent, Date.now()]); throw new HttpError(401, "Email or password is wrong"); }
  return toSession(id, a);
}

const officerAllowed = (email: string) => config.officerEmails.includes(email);
export async function googleLogin(role: Role, credential: string, device?: string) {
  if (!config.googleClientId) throw new HttpError(400, "Google sign-in is not configured");
  const ticket = await new OAuth2Client().verifyIdToken({ idToken: credential, audience: config.googleClientId }).catch(() => null);
  const p = ticket?.getPayload();
  if (!p?.email || !p.email_verified) throw new HttpError(401, "Google sign-in failed");
  const email = p.email.toLowerCase(), id = key(email, role);
  const existing = (await ref(id).get()).data() as Account | undefined;
  if (existing?.provider === "google") return toSession(id, existing);
  if (existing) {
    // Whoever made the password account never proved they own this address. Drop the password and start clean.
    const { salt: _s, hash: _h, ...rest } = existing;
    const claimed: Account = { ...rest, provider: "google", citizen: role === "citizen" ? randomBytes(16).toString("hex") : "" };
    await ref(id).set(claimed);
    return toSession(id, claimed);
  }
  if (role === "officer" && !officerAllowed(email)) throw new HttpError(403, "This Google account is not registered to a municipal organisation. Register with an activation code first.");
  const account = await createAccount(id, { email, name: (p.name || email.split("@")[0]).slice(0, 60), role, org: role === "officer" ? "Pilot municipality" : "", provider: "google" }, device);
  return toSession(id, account);
}
