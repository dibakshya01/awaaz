/** Browser side: find the person automatically, remember it for the visit, and never ask twice. */
export type Fix = { lat: number; lng: number; at: number };
const KEY = "awaaz_fix", FRESH_MS = 15 * 60_000;

export const cachedFix = (): Fix | null => {
  try { const f = JSON.parse(sessionStorage.getItem(KEY) || "null"); return f && typeof f.lat === "number" && Date.now() - f.at < FRESH_MS ? f : null; } catch { return null; }
};
export async function permission(): Promise<"granted" | "prompt" | "denied" | "unsupported"> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return "unsupported";
  try { const s = await navigator.permissions?.query({ name: "geolocation" as PermissionName }); return s ? s.state : "prompt"; } catch { return "prompt"; }
}
/** Asks the device for the position. The browser shows its own permission prompt the first time. */
export function locate(timeout = 9000): Promise<Fix> {
  return new Promise((res, rej) => navigator.geolocation.getCurrentPosition((p) => {
    const f: Fix = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), at: Date.now() };
    try { sessionStorage.setItem(KEY, JSON.stringify(f)); } catch { /* private mode */ }
    res(f);
  }, rej, { enableHighAccuracy: true, timeout, maximumAge: 120_000 }));
}
/** A position without any prompt: the remembered one, or one the person already allowed. */
export async function quietFix(): Promise<Fix | null> {
  const c = cachedFix(); if (c) return c;
  if ((await permission()) !== "granted") return null;
  try { return await locate(6000); } catch { return null; }
}
/** For a call that is about to start: the remembered position, or a quick fresh one unless the person has said no. */
export async function findCaller(): Promise<Fix | null> {
  const c = cachedFix(); if (c) return c;
  if ((await permission()) === "denied" || (await permission()) === "unsupported") return null;
  try { return await Promise.race([locate(5000), new Promise<null>((r) => setTimeout(() => r(null), 5000))]); } catch { return null; }
}
