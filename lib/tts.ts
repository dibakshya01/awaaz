import { config } from "./config";
import { addUsage, ai, emptyUsage, recordCall } from "./gemini";

export function pcmToWav(pcm: Buffer, rate = 24000): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const cache = new Map<string, Buffer>();

/** Gemini speech output. Only ever called with text this server produced or stored. */
export async function speak(text: string, requestId: string, voice = "Kore"): Promise<Buffer> {
  const key = `${voice}:${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const started = Date.now();
  const r = await ai(config.ttsLocation).models.generateContent({
    model: config.ttsModel,
    contents: [{ role: "user", parts: [{ text: text.slice(0, 900) }] }],
    config: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }, abortSignal: AbortSignal.timeout(30_000) },
  });
  const p = r.candidates?.[0]?.content?.parts?.find((x) => x.inlineData)?.inlineData;
  if (!p?.data) throw new Error("no audio returned");
  const raw = Buffer.from(p.data, "base64");
  const wav = raw.subarray(0, 4).toString() === "RIFF" ? raw : pcmToWav(raw);
  const usage = addUsage(emptyUsage(), r.usageMetadata);
  usage.audioOutputTokens ||= usage.outputTokens;
  await recordCall({ requestId, step: "tts", model: config.ttsModel, location: config.ttsLocation, usage, llmMs: Date.now() - started });
  if (cache.size > 200) cache.delete(cache.keys().next().value!);
  cache.set(key, wav);
  return wav;
}
