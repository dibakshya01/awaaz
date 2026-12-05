/** Coverage: which areas run Awaaz. The pilot footprint is sample data. */
import { WARDS } from "./taxonomy";

export const PILOT_CITY = "Kolkata";
const ALIASES: Record<string, string> = { calcutta: "kolkata", "salt lake city kolkata": "salt lake", bidhannagar: "salt lake", "park st": "park street", newtown: "new town", dumdum: "dum dum", bombay: "mumbai", bangalore: "bengaluru", madras: "chennai", poona: "pune", gurgaon: "gurugram" };
export const CITY_COORDS: Record<string, [number, number]> = {
  kolkata: [88.36, 22.57], mumbai: [72.88, 19.08], delhi: [77.21, 28.61], "new delhi": [77.21, 28.61], bengaluru: [77.59, 12.97], chennai: [80.27, 13.08], hyderabad: [78.49, 17.39], pune: [73.86, 18.52], ahmedabad: [72.57, 23.02], jaipur: [75.79, 26.91], lucknow: [80.95, 26.85], patna: [85.14, 25.59], guwahati: [91.74, 26.14], bhubaneswar: [85.82, 20.3], kochi: [76.27, 9.93], gurugram: [77.03, 28.46], noida: [77.39, 28.54], indore: [75.86, 22.72], nagpur: [79.09, 21.15], surat: [72.83, 21.17],
  london: [-0.13, 51.5], "new york": [-74.0, 40.71], dubai: [55.27, 25.2], singapore: [103.82, 1.35], dhaka: [90.41, 23.81], nairobi: [36.82, -1.29], "sao paulo": [-46.63, -23.55], tokyo: [139.69, 35.69], sydney: [151.21, -33.87], jakarta: [106.85, -6.2],
};

export interface Area { slug: string; name: string }
/** Canonical key for an area name, or null if it is not a plausible place name. */
export function parseArea(input: string): Area | null {
  const clean = input.normalize("NFC").replace(/\s+/g, " ").trim();
  if (clean.length < 2 || clean.length > 60 || !/^[\p{L}\p{M}\p{N} ,.'()-]+$/u.test(clean) || !/\p{L}{2}/u.test(clean)) return null;
  let key = clean.toLowerCase().replace(/[.'()]/g, "").replace(/[, -]+/g, " ").trim();
  key = key.replace(/ (india|west bengal|wb)$/g, "").trim();
  key = ALIASES[key] || key;
  const name = key.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());
  return { slug: key.replace(/ /g, "-"), name };
}
export function isOnboarded(a: Area): boolean {
  const key = a.slug.replace(/-/g, " ").replace(/ kolkata$/, "");
  return key === PILOT_CITY.toLowerCase() || WARDS.some((w) => w.toLowerCase() === key);
}
export function coords(a: Area): [number, number] | null {
  if (isOnboarded(a)) return CITY_COORDS.kolkata;
  const key = a.slug.replace(/-/g, " ");
  return CITY_COORDS[key] || Object.entries(CITY_COORDS).find(([c]) => key.endsWith(` ${c}`))?.[1] || null;
}
/** Placeholder contacts. Deliberately unusable so nobody mistakes them for a real office. */
export const sampleContacts = (a: Area) => [
  { office: `Municipal Commissioner's office, ${a.name}`, email: `commissioner@${a.slug.replace(/[^a-z0-9-]/g, "") || "area"}.example.org`, phone: "+91 00000 00000", hours: "Mon to Fri, 10:00 to 17:00" },
  { office: `Ward councillor, ${a.name}`, email: `councillor@${a.slug.replace(/[^a-z0-9-]/g, "") || "area"}.example.org`, phone: "+91 00000 00001", hours: "Saturdays, 11:00 to 13:00" },
];
