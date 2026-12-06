import { createHash } from "node:crypto";
import { config } from "./config";
import { hasPass } from "./pass";
import { COOKIE, isStaffRole, readSession, safeEqual } from "./session";
import { HttpError } from "./store";

const cookieValue = (req: Request, name: string) => req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

export const session = (req: Request) => readSession(cookieValue(req, COOKIE));
export const isDemo = (req: Request) => session(req)?.account === "demo";

export const isOfficer = (req: Request) => {
  const s = session(req);
  // Switching demo access off revokes every demo officer session at once.
  if (!s || !isStaffRole(s.role)) return false;
  return s.account !== "demo" || (config.showDemoPasscode && hasPass(req));
};
export function requireOfficer(req: Request) {
  if (!isOfficer(req)) throw new HttpError(401, "Officer access required");
}
export const checkPasscode = (input: string) => !!config.officerPasscode && safeEqual(input, config.officerPasscode);

/** Anonymous identity: a random id held by the browser; only its hash is stored. */
export function deviceHash(req: Request): string {
  const id = req.headers.get("x-citizen-id") || "";
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(id)) throw new HttpError(400, "Missing citizen id");
  return createHash("sha256").update(`awaaz:${id}`).digest("hex").slice(0, 32);
}
/** A signed-in citizen keeps the same identity on every device; everyone else is their browser. */
export function citizenHash(req: Request): string {
  const s = session(req);
  return s?.role === "citizen" && s.citizen ? s.citizen : deviceHash(req);
}
