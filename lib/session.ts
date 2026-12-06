/** Signed, HttpOnly sessions. The cookie carries role and the citizen identity hash; nothing secret. */
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { config } from "./config";

export const COOKIE = "awaaz_session";
export const TTL_S = 7 * 86_400;
/** Expanded staff roles; existing officers remain "officer". Live tools map staff → officer. */
export type Role = "citizen" | "officer" | "supervisor" | "admin" | "auditor";
export interface Session {
  role: Role;
  account: string;
  citizen: string;
  name: string;
  org: string;
  /** Server-assigned municipality id. Never taken from the client. */
  tenantId?: string;
  department?: string;
  wards?: string[];
  exp: number;
}
export const isStaffRole = (role: Role | string | undefined) =>
  role === "officer" || role === "supervisor" || role === "admin";

const mac = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");
export const safeEqual = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function issueSession(s: Omit<Session, "exp">, secret = config.sessionSecret, now = Date.now(), ttl = TTL_S) {
  if (!secret) throw new Error("SESSION_SECRET is not set");
  const payload = Buffer.from(JSON.stringify({ ...s, exp: now + ttl * 1000 })).toString("base64url");
  return `${payload}.${mac(payload, secret)}`;
}
export function readSession(token: string | undefined, secret = config.sessionSecret, now = Date.now()): Session | null {
  if (!token || !secret) return null;
  const [payload, sig, extra] = token.split(".");
  if (!sig || extra !== undefined || !safeEqual(sig, mac(payload, secret))) return null;
  try { const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session; return s.exp > now ? s : null; } catch { return null; }
}
export const sessionCookie = (value: string, age = TTL_S) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

const derive = (password: string, salt: string) => new Promise<string>((res, rej) => scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k.toString("base64url")))));
export async function hashPassword(password: string) { const salt = randomBytes(16).toString("base64url"); return { salt, hash: await derive(password, salt) }; }
export async function verifyPassword(password: string, salt: string, hash: string) { return safeEqual(await derive(password, salt), hash); }
