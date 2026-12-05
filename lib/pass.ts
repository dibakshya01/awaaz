/** The reviewer pass: a link or code that unlocks full limits and the demo Control Room, with no account. */
import { createHmac } from "node:crypto";
import { config } from "./config";
import { safeEqual } from "./session";

export const PASS_COOKIE = "awaaz_pass";
/** Covers judging and the finale. */
export const PASS_UNTIL = Date.parse("2026-12-25T00:00:00Z");
const sign = (v: string, secret: string) => createHmac("sha256", secret).update(`pass:${v}`).digest("base64url");

export const checkCode = (code: string) => !!config.judgePass && safeEqual(code.trim().toLowerCase(), config.judgePass);
export function passCookie(secret = config.sessionSecret, now = Date.now()) {
  const v = String(PASS_UNTIL);
  const age = Math.max(0, Math.floor((PASS_UNTIL - now) / 1000));
  return `${PASS_COOKIE}=${v}.${sign(v + config.judgePass, secret)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}
export function hasPass(req: Request, secret = config.sessionSecret, now = Date.now()): boolean {
  if (!config.judgePass) return true;
  const raw = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${PASS_COOKIE}=`))?.slice(PASS_COOKIE.length + 1);
  const [until, mac] = (raw || "").split(".");
  // Changing the code invalidates every pass already handed out.
  return !!mac && !!secret && safeEqual(mac, sign(until + config.judgePass, secret)) && Number(until) > now;
}
