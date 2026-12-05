/** A small municipal knowledge base. The starting documents are invented samples, not official policy. */
import { screen } from "./safety";
import { db, HttpError, newId } from "./store";

export const KINDS = ["Policy", "Process", "Circular", "FAQ"] as const;
export interface Doc { id: string; title: string; kind: string; department: string; body: string; updatedAt: string; by: string; sample?: boolean; amendments: { at: string; by: string; text: string }[] }

const at = "2026-12-01T09:00:00.000Z";
const seed = (id: string, kind: string, department: string, title: string, body: string): Doc => ({ id, kind, department, title, body, updatedAt: at, by: "sample", sample: true, amendments: [] });
export const SEED: Doc[] = [
  seed("KB-manhole", "Process", "Drainage & Sewerage", "Open manhole response", "Treat as an emergency. A crew barricades the spot within 4 hours and replaces the cover within 24 hours. The ward officer is informed at once. Near a school or market, post a person until barricaded."),
  seed("KB-pothole", "Policy", "Roads", "Pothole repair standard", "Potholes rated severity 4 or 5 are patched within 48 hours, others within 7 days. A repair photo from the same viewpoint is attached before closing. During monsoon, use cold mix and revisit within 30 days."),
  seed("KB-light", "Process", "Lighting & Electrical", "Streetlight maintenance", "A dark streetlight is repaired within 96 hours. Exposed wiring is isolated the same day. Report the pole number where it is visible."),
  seed("KB-waste", "Process", "Solid Waste", "Solid waste collection", "Door to door collection every morning from 6 to 10. A missed lane is covered the same day if reported before noon. Wet and dry waste are kept separate."),
  seed("KB-monsoon", "Circular", "Drainage & Sewerage", "Monsoon drain desilting", "Drains in low lying wards are desilted before 31 May. Waterlogging reports during heavy rain are grouped by lane and attended pump first."),
  seed("KB-water", "Process", "Water Supply", "Planned water interruption", "Residents of affected lanes are told at least 24 hours ahead with the expected restoration time. Tankers are arranged for interruptions longer than 8 hours."),
  seed("KB-closure", "Policy", "Ward Office", "Closing a grievance", "An official closes a grievance after the work is done. The resident has 48 hours to object, which reopens it. With no objection it closes automatically. Overriding the photo check is recorded."),
  seed("KB-marriage", "FAQ", "Ward Office", "Marriage registration desk", "Bring age proof and address proof of both people, a wedding photograph and three witnesses with identity. Allow about 30 days including the notice period."),
];
const MAX_ADDED = 40;
const col = () => db().collection("knowledge");

export async function listDocs(): Promise<Doc[]> {
  const stored = (await col().get()).docs.map((d) => d.data() as Doc);
  const byId = new Map([...SEED, ...stored].map((d) => [d.id, d]));
  return [...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
}
export function rankDocs(docs: Doc[], query: string) {
  const words = query.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  return docs.map((d) => ({ d, n: words.reduce((a, w) => a + (d.title.toLowerCase().includes(w) ? 3 : 0) + (`${d.body} ${d.department} ${d.kind} ${d.amendments.map((x) => x.text).join(" ")}`.toLowerCase().includes(w) ? 1 : 0), 0) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.d);
}
export const searchDocs = async (q: string) => rankDocs(await listDocs(), q);

async function clean(text: string) {
  const r = await screen(text, true);
  if (r.status === "blocked") throw new HttpError(422, "That wording did not pass content screening");
  if (r.status === "unavailable") throw new HttpError(503, "Changes are paused for a moment. Please try again.");
}
export async function addDoc(input: { title: string; kind: string; body: string; department?: string; by: string }) {
  const title = input.title.trim().slice(0, 90), body = input.body.trim().slice(0, 2000);
  if (title.length < 4 || body.length < 10) throw new HttpError(400, "Give the document a title and a few lines of wording");
  if ((await col().count().get()).data().count >= MAX_ADDED) throw new HttpError(429, "The demo knowledge base is full. Remove an added document first.");
  await clean(`${title}\n${body}`);
  const d: Doc = { id: newId("KB"), title, body, kind: (KINDS as readonly string[]).includes(input.kind) ? input.kind : "Policy", department: (input.department || "Ward Office").slice(0, 40), updatedAt: new Date().toISOString(), by: input.by, amendments: [] };
  await col().doc(d.id).set(d);
  return d;
}
export async function amendDoc(id: string, change: string, by: string) {
  const text = change.trim().slice(0, 600);
  if (text.length < 4) throw new HttpError(400, "Say what should change");
  const old = (await listDocs()).find((d) => d.id.toLowerCase() === id.trim().toLowerCase());
  if (!old) throw new HttpError(404, "Document not found");
  await clean(text);
  const now = new Date().toISOString();
  const d: Doc = { ...old, updatedAt: now, amendments: [...old.amendments, { at: now, by, text }].slice(-12) };
  await col().doc(d.id).set(d);
  return d;
}
/** Removes an added document, or the amendments made to a sample one. */
export const removeDoc = (id: string) => col().doc(id).delete();
