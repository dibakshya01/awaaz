// One Cloud Run service: Next.js plus a WebSocket bridge to the Gemini Live API.
// Browser audio -> this bridge -> Gemini Live -> back. Tools run through the app's own APIs under the caller's role.
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import next from "next";
import { WebSocketServer } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3000);
process.env.INTERNAL_SECRET ||= randomBytes(32).toString("hex");
const MAX_SESSION_MS = 5 * 60_000, MAX_SESSIONS = 12, MAX_PER_IP = 3;

const app = next({ dev, hostname: "0.0.0.0", port });
await app.prepare();
const handle = app.getRequestHandler();
const upgrade = app.getUpgradeHandler();
const server = createServer((req, res) => handle(req, res));
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const perIp = new Map();

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname !== "/ws/live") return upgrade(req, socket, head);
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",").at(-1).trim();
  let sameOrigin = false;
  try { sameOrigin = new URL(req.headers.origin).host === req.headers.host; } catch {}
  if (!sameOrigin || wss.clients.size >= MAX_SESSIONS || (perIp.get(ip) || 0) >= MAX_PER_IP) { socket.write("HTTP/1.1 429 Too Many Requests\r\n\r\n"); return socket.destroy(); }
  wss.handleUpgrade(req, socket, head, (ws) => {
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    ws.on("close", () => perIp.set(ip, Math.max(0, (perIp.get(ip) || 1) - 1)));
    bridge(ws, req, url).catch((e) => { console.error("live_bridge_failed", e.message); fail(ws, "The voice agent could not start."); });
  });
});

const send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
const fail = (ws, message) => { send(ws, { type: "error", message }); ws.close(); };

function loud(buf) {
  let sum = 0; const n = buf.length >> 1;
  for (let i = 0; i < n; i++) sum += buf.readInt16LE(i * 2) ** 2;
  return n > 0 && Math.sqrt(sum / n) > 700;
}

async function bridge(ws, req, url) {
  const role = url.searchParams.get("role") === "officer" ? "officer" : "citizen";
  const id = `LV-${randomUUID().slice(0, 8)}`;
  const headers = { "content-type": "application/json", "x-internal": process.env.INTERNAL_SECRET, cookie: req.headers.cookie || "", "x-citizen-id": url.searchParams.get("cid") || "", "x-forwarded-for": String(req.headers["x-forwarded-for"] || "") };
  const api = async (path, body) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/live/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j.error || r.status), { public: j.error });
    return j;
  };
  const queued = [];
  let session, lastSpeech = 0, turnStart = 0, firstAudio = 0, usage;
  ws.on("message", (data, binary) => (session ? onClient(data, binary) : queued.length < 200 && queued.push([data, binary])));

  let cfg;
  try { cfg = await api("session", { role, language: (url.searchParams.get("lang") || "").slice(0, 12) }); }
  catch (e) { return fail(ws, e.public || "The voice agent could not start."); }

  const ai = new GoogleGenAI({ vertexai: true, project: cfg.project, location: cfg.location });
  const live = await ai.live.connect({
    model: cfg.model,
    config: { responseModalities: [Modality.AUDIO], systemInstruction: cfg.system, tools: [{ functionDeclarations: cfg.tools }], inputAudioTranscription: {}, outputAudioTranscription: {} },
    callbacks: {
      onmessage: (m) => onModel(m).catch((e) => console.error("live_message_failed", e.message)),
      onerror: (e) => { console.error("live_error", e.message); fail(ws, "The voice connection dropped."); },
      onclose: () => { send(ws, { type: "ended" }); ws.close(); },
    },
  });
  if (ws.readyState !== 1) return live.close();
  session = live;
  const timer = setTimeout(() => fail(ws, "This voice session reached its time limit."), MAX_SESSION_MS);
  ws.on("close", () => { clearTimeout(timer); try { session.close(); } catch {} });
  send(ws, { type: "ready", model: cfg.model, region: cfg.location });
  queued.splice(0).forEach(([d, b]) => onClient(d, b));

  function onClient(data, binary) {
    try {
      if (binary) {
        if (loud(data)) { lastSpeech = Date.now(); firstAudio = 0; }
        return session.sendRealtimeInput({ audio: { data: data.toString("base64"), mimeType: "audio/pcm;rate=16000" } });
      }
      const m = JSON.parse(data.toString());
      if (m.type === "text" && typeof m.text === "string") { lastSpeech = Date.now(); firstAudio = 0; session.sendClientContent({ turns: [{ role: "user", parts: [{ text: m.text.slice(0, 500) }] }], turnComplete: true }); }
    } catch (e) { console.error("live_client_failed", e.message); }
  }

  async function onModel(m) {
    usage = m.usageMetadata || usage;
    const c = m.serverContent;
    for (const p of c?.modelTurn?.parts || []) {
      if (!p.inlineData?.data || ws.readyState !== 1) continue;
      if (!firstAudio) {
        firstAudio = Date.now(); turnStart = lastSpeech || firstAudio;
        send(ws, { type: "latency", ms: firstAudio - turnStart });
      }
      ws.send(Buffer.from(p.inlineData.data, "base64"));
    }
    if (c?.inputTranscription?.text) send(ws, { type: "transcript", who: "you", text: c.inputTranscription.text });
    if (c?.outputTranscription?.text) send(ws, { type: "transcript", who: "agent", text: c.outputTranscription.text });
    if (c?.interrupted) send(ws, { type: "interrupted" });
    if (c?.turnComplete) {
      send(ws, { type: "turn" });
      if (firstAudio && usage) api("metric", { session: id, latencyMs: firstAudio - turnStart, durationMs: Date.now() - turnStart, usage }).catch((e) => console.error("live_metric_failed", e.message));
      firstAudio = 0; usage = undefined;
    }
    if (m.toolCall?.functionCalls?.length) {
      const responses = [];
      for (const f of m.toolCall.functionCalls) {
        send(ws, { type: "tool", name: f.name, args: f.args, status: "running" });
        let result;
        try { result = (await api("tool", { role, name: f.name, args: f.args })).result; }
        catch (e) { result = { error: e.public || "The action failed" }; }
        send(ws, { type: "tool", name: f.name, status: result?.error ? "failed" : "done", result });
        responses.push({ id: f.id, name: f.name, response: { result } });
      }
      lastSpeech = Date.now(); firstAudio = 0;
      session.sendToolResponse({ functionResponses: responses });
    }
  }
}

server.listen(port, "0.0.0.0", () => console.log(`Awaaz listening on ${port}`));
