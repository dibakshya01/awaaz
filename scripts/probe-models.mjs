// Which Gemini models actually answer, per location? Run with ADC.
import { GoogleGenAI } from "@google/genai";
const project = process.env.GOOGLE_CLOUD_PROJECT;
const text = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash"];
const tts = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-tts"];
const live = ["gemini-3.8-live", "gemini-live-2.5-flash-native-audio"];
const locations = ["asia-south1", "global", "us-central1"];
const short = (e) => (e.message.match(/"code":\s*(\d+)/)?.[1] || "") + " " + e.message.replace(/\s+/g, " ").slice(0, 90);
for (const location of locations) {
  const ai = new GoogleGenAI({ vertexai: true, project, location });
  await Promise.all(text.map(async (model) => {
    const t = Date.now();
    try { await ai.models.generateContent({ model, contents: "Reply with OK" }); console.log("TEXT", location, model, "OK", Date.now() - t, "ms"); }
    catch (e) { console.log("TEXT", location, model, "no", short(e)); }
  }));
  await Promise.all(tts.map(async (model) => {
    const t = Date.now();
    try {
      const r = await ai.models.generateContent({ model, contents: "Say: namaste", config: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } });
      const p = r.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      console.log("TTS", location, model, "OK", Date.now() - t, "ms", p?.mimeType);
    } catch (e) { console.log("TTS", location, model, "no", short(e)); }
  }));
  for (const model of live) {
    const t = Date.now();
    const result = await new Promise(async (resolve) => {
      const timer = setTimeout(() => resolve("timeout"), 15000);
      let audio = 0, session, first;
      const done = (v) => { clearTimeout(timer); try { session?.close(); } catch {} resolve(v); };
      try {
        session = await ai.live.connect({ model, config: { responseModalities: ["AUDIO"] }, callbacks: {
          onmessage: (m) => { if (m.serverContent?.modelTurn?.parts?.some((p) => p.inlineData)) { audio++; first ??= Date.now(); } if (m.serverContent?.turnComplete) done(`OK first-audio ${first - sent}ms chunks ${audio}`); },
          onerror: (e) => done("no " + e.message), onclose: (e) => done("closed " + e.code + " " + String(e.reason).slice(0, 90)),
        } });
        var sent = Date.now();
        session.sendClientContent({ turns: [{ role: "user", parts: [{ text: "Say hello in one short sentence." }] }], turnComplete: true });
      } catch (e) { done("no " + short(e)); }
    });
    console.log("LIVE", location, model, result);
  }
}
process.exit(0);
