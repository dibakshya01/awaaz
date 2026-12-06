/** Lists (and with DELETE=1 removes) tickets whose spoken or typed report says "QA test". Backs them up first. */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { db } from "@/lib/store";

// Tickets filed by the 30-report benchmark carry a known test identity.
const bench = new Set(Array.from({ length: 60 }, (_, i) => createHash("sha256").update(`awaaz:qa-bench-${String(1000 + i).padStart(8, "0")}`).digest("hex").slice(0, 32)));
const hit: { id: string; grievanceId: string; createdAt: string; channel: string; ward: string; summary: string; ticket: unknown; grievance: unknown; contact: unknown }[] = [];
for (const d of (await db().collection("tickets").get()).docs) {
  const t = d.data();
  const g = (await db().collection("grievances").doc(t.grievanceId).get()).data();
  if (bench.has(t.citizenHash) || /\bqa test\b/i.test(`${t.summary} ${t.transcript} ${g?.description ?? ""}`)) {
    const c = (await db().collection("contacts").doc(d.id).get()).data();
    hit.push({ id: d.id, grievanceId: t.grievanceId, createdAt: t.createdAt, channel: t.channel, ward: t.ward, summary: String(t.summary).slice(0, 70), ticket: t, grievance: g, contact: c ? { ...c, email: "(removed from backup)" } : null });
  }
}
console.log(`matching tickets: ${hit.length}`);
for (const h of hit.sort((a, b) => a.createdAt.localeCompare(b.createdAt))) console.log(h.createdAt.slice(0, 16), h.id, h.channel, h.ward, "|", h.summary);
if (process.env.DELETE === "1") {
  writeFileSync("../submission/deleted-qa-tickets-backup-2.json", JSON.stringify(hit, null, 1));
  for (const h of hit) { await db().recursiveDelete(db().collection("grievances").doc(h.grievanceId)); await db().recursiveDelete(db().collection("tickets").doc(h.id)); await db().recursiveDelete(db().collection("contacts").doc(h.id)); }
  console.log(`removed ${hit.length}; backup in submission/deleted-qa-tickets-backup-2.json`);
}
process.exit(0);
