/** Rough centres of the sample wards, for suggesting a ward from a shared location. Not a delimitation. */
export const WARD_AT: Record<string, [number, number]> = {
  "Park Street": [22.553, 88.352], Gariahat: [22.5186, 88.3669], "Salt Lake": [22.5867, 88.417], Behala: [22.498, 88.31],
  Shyambazar: [22.601, 88.373], "Dum Dum": [22.623, 88.42], Tollygunge: [22.499, 88.345], "New Town": [22.581, 88.46],
};
const km = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180)) * 111;
/** The nearest sample ward, or null when the person is nowhere near the pilot city. */
export function nearestWard(lat: number, lng: number, within = 12): string | null {
  const [name, d] = Object.entries(WARD_AT).map(([n, at]) => [n, km([lat, lng], at)] as const).sort((a, b) => a[1] - b[1])[0];
  return d <= within ? name : null;
}
/** The closest sample ward wherever the person is, and whether they are really inside the pilot city. */
export function wardFor(lat: number, lng: number): { ward: string; inside: boolean } {
  const [name] = Object.entries(WARD_AT).map(([n, at]) => [n, km([lat, lng], at)] as const).sort((a, b) => a[1] - b[1])[0];
  return { ward: name, inside: nearestWard(lat, lng) !== null };
}
/** One sentence for the voice agents: where the caller was found, so they never ask for it. */
export function foundLine(lat: unknown, lng: unknown): { line: string; ward: string; geo: { lat: number; lng: number } } | null {
  const a = Number(lat), b = Number(lng);
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180 || (!a && !b)) return null;
  const w = wardFor(a, b);
  return { geo: { lat: a, lng: b }, ward: w.ward, line: `The caller's location was found automatically from their phone: ${w.inside ? `ward ${w.ward}` : `outside the pilot city, so use the closest sample ward, ${w.ward}`}. Never ask for the ward or the place. Use ${w.ward} when you file anything, and tell them in one short sentence that you found their location automatically.` };
}
export const mapQuery = (geo: { lat: number; lng: number } | undefined, ward: string) => (geo ? `${geo.lat},${geo.lng}` : `${ward}, Kolkata`);
export const mapEmbed = (q: string, zoom = 15) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${zoom}&output=embed`;
export const mapLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
export const calendarLink = (title: string, details: string, at?: string) => {
  const start = at ? new Date(at) : null;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(details)}${start ? `&dates=${stamp(start)}/${stamp(new Date(start.getTime() + 30 * 60_000))}` : ""}`;
};
