import { FieldValue } from "@google-cloud/firestore";
import { isOnboarded, parseArea, sampleContacts, type Area } from "./areas";
import { screen } from "./safety";
import { db, HttpError } from "./store";

export interface Petition { slug: string; name: string; signatures: number; createdAt: string }
const ref = (slug: string) => db().collection("petitions").doc(slug);

export function requireArea(input: string): Area {
  const a = parseArea(input);
  if (!a) throw new HttpError(400, "Enter a place name, for example a ward, town or city");
  return a;
}
export const findPetition = async (slug: string) => (await ref(slug).get()).data() as Petition | undefined;

/** Create the area's petition if it is new, otherwise join the existing one. */
export async function openPetition(input: string): Promise<{ petition: Petition; created: boolean }> {
  const a = requireArea(input);
  if (isOnboarded(a)) throw new HttpError(409, `${a.name} is already on Awaaz`);
  const existing = await findPetition(a.slug);
  if (existing) return { petition: existing, created: false };
  // The name becomes a public page, so it must pass content screening; no screening, no new page.
  const check = await screen(a.name, true);
  if (check.status === "blocked") throw new HttpError(422, "That name did not pass content screening");
  if (check.status === "unavailable") throw new HttpError(503, "New petitions are paused for a moment. Please try again.");
  return db().runTransaction(async (tx) => {
    const d = await tx.get(ref(a.slug));
    if (d.exists) return { petition: d.data() as Petition, created: false };
    const petition: Petition = { slug: a.slug, name: a.name, signatures: 0, createdAt: new Date().toISOString() };
    tx.set(ref(a.slug), petition);
    return { petition, created: true };
  });
}

/** One signature per person; only counts are ever shown. */
export async function sign(slug: string, citizen: string) {
  return db().runTransaction(async (tx) => {
    const p = await tx.get(ref(slug));
    if (!p.exists) throw new HttpError(404, "Petition not found");
    const mine = ref(slug).collection("signatures").doc(citizen);
    const already = (await tx.get(mine)).exists;
    if (!already) { tx.set(mine, { at: new Date().toISOString() }); tx.update(ref(slug), { signatures: FieldValue.increment(1) }); }
    return { signatures: (p.data() as Petition).signatures + (already ? 0 : 1), already };
  });
}
export async function petitionView(slug: string, citizen?: string) {
  const petition = await findPetition(slug);
  if (!petition) throw new HttpError(404, "Petition not found");
  const signed = citizen ? (await ref(slug).collection("signatures").doc(citizen).get()).exists : false;
  return { petition, signed, contacts: sampleContacts({ slug: petition.slug, name: petition.name }) };
}
