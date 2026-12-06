import { logEvent, newRef } from "./log";
import { HttpError } from "./store";

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } });

export function fail(e: unknown) {
  if (e instanceof HttpError) return json({ error: e.message }, e.status);
  const ref = newRef(), err = e as Error;
  logEvent("ERROR", "unhandled", { ref, error: String(err?.message || e).slice(0, 500), stack: String(err?.stack || "").slice(0, 2000) });
  return json({ error: "Something went wrong. Please try again.", ref }, 500, { "x-error-ref": ref });
}

/** Rejects cross-site state changes made with the officer cookie. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Cross-origin request refused");
}

const hits = new Map<string, number[]>();
export function rateLimit(req: Request, bucket: string, max: number, windowMs = 60_000) {
  let ip = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  if (ip.includes(":")) ip = ip.split(":").slice(0, 4).join(":"); // one IPv6 subscriber, one bucket
  const key = `${bucket}:${ip}`, now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, "Too many requests. Please wait a minute.");
  recent.push(now);
  hits.set(key, recent);
  while (hits.size > 5000) hits.delete(hits.keys().next().value!); // oldest first, never a global reset
}

/** Gives back the last hit of a bucket, for requests that ended up costing the person nothing. */
export function unhit(req: Request, bucket: string) {
  let ip = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  if (ip.includes(":")) ip = ip.split(":").slice(0, 4).join(":");
  hits.get(`${bucket}:${ip}`)?.pop();
}
