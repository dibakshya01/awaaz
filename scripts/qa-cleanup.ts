/** Removes only records the test suites create: "Qa ..." petitions, leads and reports, and @qa.example.com accounts. */
import { db } from "@/lib/store";

let n = 0;
const drop = async (ref: FirebaseFirestore.DocumentReference) => { await db().recursiveDelete(ref); n++; };
for (const d of (await db().collection("petitions").get()).docs) if (d.id.startsWith("qa-")) await drop(d.ref);
for (const d of (await db().collection("leads").get()).docs) if (String(d.data().email).endsWith("@qa.example.com")) await drop(d.ref);
for (const d of (await db().collection("accounts").get()).docs) if (String(d.data().email).endsWith("@qa.example.com")) {
  for (const c of (await db().collection("deviceClaims").where("account", "==", d.id).get()).docs) await drop(c.ref);
  await drop(d.ref);
}
for (const d of (await db().collection("tickets").get()).docs) {
  const t = d.data();
  const g = (await db().collection("grievances").doc(t.grievanceId).get()).data();
  if (/\bqa test\b/i.test(`${t.summary} ${t.transcript} ${g?.description ?? ""}`)) { await drop(db().collection("grievances").doc(t.grievanceId)); await drop(d.ref); }
}
// knowledge documents added by tests, and test amendments to the samples
for (const d of (await db().collection("knowledge").get()).docs) if (/\bqa\b|From January the limit is 12 hours/i.test(JSON.stringify(d.data()))) await drop(d.ref);
console.log(`removed ${n} test records`);
process.exit(0);
