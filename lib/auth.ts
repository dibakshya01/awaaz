import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config";
import { HttpError } from "./store";

export const COOKIE = "awaaz_officer";
const TTL_MS = 8 * 3600_000;

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");
const safeEqual = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest(), y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

export function issueSession(secret = config.sessionSecret, now = Date.now()) {
  const payload = `officer.${now + TTL_MS}`;
  return `${payload}.${sign(payload, secret)}`;
}
export function verifySession(token: string | undefined, secret = config.sessionSecret, now = Date.now()): boolean {
  if (!token || !secret) return false;
  const [role, exp, mac] = token.split(".");
  if (role !== "officer" || !mac) return false;
  return safeEqual(mac, sign(`${role}.${exp}`, secret)) && Number(exp) > now;
}
export const checkPasscode = (input: string) => !!config.officerPasscode && safeEqual(input, config.officerPasscode);

const cookieValue = (req: Request, name: string) =>
  req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

export const isOfficer = (req: Request) => verifySession(cookieValue(req, COOKIE));
export function requireOfficer(req: Request) {
  if (!isOfficer(req)) throw new HttpError(401, "Officer access required");
}

/** Anonymous citizen identity: a random id held by the browser; only its hash is stored. */
export function citizenHash(req: Request): string {
  const id = req.headers.get("x-citizen-id") || "";
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(id)) throw new HttpError(400, "Missing citizen id");
  return createHash("sha256").update(`awaaz:${id}`).digest("hex").slice(0, 32);
}
