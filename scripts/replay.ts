/**
 * Population-scale replay: synthetic spoken complaints in five languages go through the real
 * understanding and redaction pipeline. Everything created is flagged synthetic and shown as sample data.
 *   npx vite-node --config vitest.config.ts scripts/replay.ts 500
 */
import { Type } from "@google/genai";
import { config } from "@/lib/config";
import { ai } from "@/lib/gemini";
import { intake } from "@/lib/intake";
import { pcmToWav } from "@/lib/tts";

const TOTAL = Number(process.argv.at(-1)) || 500;
const LANGS = ["English", "Hindi", "Bengali", "Tamil", "Marathi"];
const VOICES = ["Kore", "Puck", "Charon", "Aoede", "Fenrir", "Leda"];
// A few hotspots plus a long tail, the way real complaints arrive.
const HOTSPOTS: [string, string, number, number][] = [
  ["a dangerous pothole near the bus stop", "Gariahat", 20, 4],
  ["a blocked drain leaving the lane waterlogged and smelling", "Behala", 17, 4],
  ["garbage not collected for days and overflowing", "Shyambazar", 13, 3],
  ["street lights not working, the road is dark at night", "Park Street", 11, 3],
  ["no water supply in the mornings", "Dum Dum", 9, 4],
];
const TAIL = ["an open manhole", "a leaking water pipe", "a broken footpath", "illegal dumping of construction waste", "hawkers or vehicles blocking the footpath", "exposed electric wire on a lamp post", "dirty water from the tap"];
const WARDS = ["Park Street", "Gariahat", "Salt Lake", "Behala", "Shyambazar", "Dum Dum", "Tollygunge", "New Town"];

const pick = <T,>(a: T[], i: number) => a[i % a.length];
async function retry<T>(f: () => Promise<T>, tries = 5): Promise<T> {
  for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= tries - 1) throw e; await new Promise((r) => setTimeout(r, 2000 * 2 ** i + Math.random() * 1000)); }
}
async function pool<T>(items: T[], n: number, f: (t: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const i = next++; await f(items[i], i); } }));
}

const plan: { issue: string; ward: string; severity: number; language: string }[] = [];
for (const [issue, ward, share, sev] of HOTSPOTS) for (let i = 0; i < Math.round((share / 100) * TOTAL); i++) plan.push({ issue, ward, severity: Math.max(1, Math.min(5, sev + (i % 3) - 1)), language: pick(LANGS, i) });
for (let i = 0; plan.length < TOTAL; i++) plan.push({ issue: pick(TAIL, i), ward: pick(WARDS, i * 3 + 1), severity: 1 + (i % 5), language: pick(LANGS, i + 2) });

console.log(`writing ${plan.length} scripts`);
const lines: string[] = new Array(plan.length);
const batches = Array.from({ length: Math.ceil(plan.length / 20) }, (_, b) => plan.slice(b * 20, b * 20 + 20).map((p, k) => ({ n: b * 20 + k, ...p })));
await pool(batches, 4, async (batch) => {
  const r = await retry(() => ai().models.generateContent({
    model: config.model,
    contents: [{ role: "user", parts: [{ text: JSON.stringify(batch.map(({ n, issue, ward, language }) => ({ n, issue, ward, language }))) }] }],
    config: { systemInstruction: "For each item write what an ordinary resident would say aloud to report it: 1 or 2 casual sentences in the given language and its native script, mentioning a plausible landmark in the ward. Vary wording and tone strongly between items. No personal names or phone numbers.", temperature: 1.1, responseMimeType: "application/json", responseSchema: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { n: { type: Type.INTEGER }, text: { type: Type.STRING } }, required: ["n", "text"] } } },
  }));
  for (const x of JSON.parse(r.text || "[]")) lines[x.n] = x.text;
});

let ok = 0, failed = 0, routed = false;
const started = Date.now();
await pool(plan, 6, async (p, i) => {
  try {
    if (!lines[i]) throw new Error("no script");
    const tts = await retry(() => ai(config.ttsLocation).models.generateContent({ model: config.ttsModel, contents: [{ role: "user", parts: [{ text: lines[i] }] }], config: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: pick(VOICES, i) } } } } }));
    const raw = Buffer.from(tts.candidates![0].content!.parts!.find((x) => x.inlineData)!.inlineData!.data!, "base64");
    const audio = { data: raw.subarray(0, 4).toString() === "RIFF" ? raw : pcmToWav(raw), mime: "audio/wav" };
    const route = !routed && i === 0; if (route) routed = true; // one item takes the full agent path
    await retry(() => intake({ citizenHash: `replay-${i}`, severity: p.severity, ward: p.ward, audio, channel: "bulk_replay", synthetic: true, skipRouting: !route }), 3);
    ok++;
  } catch (e) { failed++; console.error("item", i, (e as Error).message.slice(0, 140)); }
  if ((ok + failed) % 25 === 0) console.log(`${ok} ok, ${failed} failed, ${Math.round((Date.now() - started) / 1000)}s`);
});
console.log(`replay done: ${ok} ok, ${failed} failed in ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(0);
