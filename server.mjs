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
const MAX_SESSION_MS = 5 * 60_000, IDLE_MS = 90_000, MAX_SESSIONS = 12, MAX_PER_IP = 2, UPGRADES_PER_MIN = 10;
// These change records, so a person has to tap Confirm; a model alone cannot be talked into them.
const NEEDS_CONFIRM = new Set(["move_ticket", "start_campaign", "object_to_closure", "add_document", "update_document", "file_report", "me_too", "answer_campaign", "book_appointment"]);
const recent = new Map();

const app = next({ dev, hostname: "0.0.0.0", port });
await app.prepare();
const handle = app.getRequestHandler();
const upgrade = app.getUpgradeHandler();
// Every other address of this service (the short Cloud Run address, old test links) leads to the one public address.
const CANON = (() => { try { return new URL(process.env.PUBLIC_URL).host; } catch { return ""; } })();
const server = createServer((req, res) => {
  const host = String(req.headers.host || "");
  if (CANON && host !== CANON && host.endsWith(".run.app") && (req.method === "GET" || req.method === "HEAD")) {
    res.writeHead(308, { location: `https://${CANON}${req.url}`, "cache-control": "public, max-age=300" }); return res.end();
  }
  handle(req, res);
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const perIp = new Map();

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname !== "/ws/live") return upgrade(req, socket, head);
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",").at(-1).trim();
  let sameOrigin = false;
  try { sameOrigin = new URL(req.headers.origin).host === req.headers.host; } catch {}
  const tries = (recent.get(ip) || []).filter((t) => Date.now() - t < 60_000);
  tries.push(Date.now()); recent.set(ip, tries); if (recent.size > 2000) recent.delete(recent.keys().next().value);
  if (!sameOrigin || tries.length > UPGRADES_PER_MIN || wss.clients.size >= MAX_SESSIONS || (perIp.get(ip) || 0) >= MAX_PER_IP) { socket.write("HTTP/1.1 429 Too Many Requests\r\n\r\n"); return socket.destroy(); }
  wss.handleUpgrade(req, socket, head, (ws) => {
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    ws.on("error", (e) => { console.error("live_socket_error", e.message); ws.terminate(); });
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
  // Where the phone says the caller is, found automatically by the page. Checked again on the server.
  const here = { lat: Number(url.searchParams.get("lat")), lng: Number(url.searchParams.get("lng")) };
  const id = `LV-${randomUUID().slice(0, 8)}`;
  const headers = { "content-type": "application/json", "x-internal": process.env.INTERNAL_SECRET, cookie: req.headers.cookie || "", "x-forwarded-for": String(req.headers["x-forwarded-for"] || "") };
  const api = async (path, body) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/live/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j.error || r.status), { public: j.error });
    return j;
  };
  const queued = [], confirms = new Map();
  let session, lastSpeech = 0, turnStart = 0, firstAudio = 0, usage, textTurns = 0, active = Date.now(); // firstAudio is per turn: noise during a reply must not restart the clock
  // The anonymous id arrives as the first message, never in the URL, so it stays out of request logs.
  const hello = new Promise((resolve) => {
    const wait = setTimeout(() => resolve(""), 4000);
    ws.on("message", (data, binary) => {
      if (!binary) {
        let m; try { m = JSON.parse(data.toString()); } catch { return; }
        if (m.type === "hello") { clearTimeout(wait); return resolve(String(m.cid || "")); }
        if (m.type === "confirm") return confirms.get(m.id)?.(m.ok === true);
      }
      if (session) onClient(data, binary); else if (queued.length < 200) queued.push([data, binary]);
    });
  });
  headers["x-citizen-id"] = await hello;

  let cfg;
  try { cfg = await api("session", { role, language: (url.searchParams.get("lang") || "").slice(0, 12), agent: (url.searchParams.get("agent") || "").slice(0, 12), lat: here.lat, lng: here.lng }); }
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
  const idle = setInterval(() => { if (Date.now() - active > IDLE_MS) fail(ws, "Call ended after a quiet spell. Tap to start again."); }, 5000);
  ws.on("close", () => { clearTimeout(timer); clearInterval(idle); confirms.forEach((f) => f(false)); try { session.close(); } catch {} });
  send(ws, { type: "ready", model: cfg.model, region: cfg.location });
  queued.splice(0).forEach(([d, b]) => onClient(d, b));

  function onClient(data, binary) {
    try {
      if (binary) {
        if (loud(data)) { active = Date.now(); if (!firstAudio) lastSpeech = active; }
        return session.sendRealtimeInput({ audio: { data: data.toString("base64"), mimeType: "audio/pcm;rate=16000" } });
      }
      const m = JSON.parse(data.toString());
      if (m.type === "text" && typeof m.text === "string" && ++textTurns <= 30) { active = lastSpeech = Date.now(); firstAudio = 0; session.sendClientContent({ turns: [{ role: "user", parts: [{ text: m.text.slice(0, 500) }] }], turnComplete: true }); }
    } catch (e) { console.error("live_client_failed", e.message); }
  }

  function ask(f) {
    const key = randomUUID();
    send(ws, { type: "confirm", id: key, name: f.name, args: f.args });
    return new Promise((resolve) => {
      const done = (ok) => { clearTimeout(t); confirms.delete(key); resolve(ok); };
      const t = setTimeout(() => done(false), 45_000);
      confirms.set(key, done);
    });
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
    if (c?.interrupted) { send(ws, { type: "interrupted" }); firstAudio = 0; lastSpeech = Date.now(); }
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
        if (NEEDS_CONFIRM.has(f.name) && !(await ask(f))) result = { error: "The person did not confirm. Nothing was changed." };
        else try { result = (await api("tool", { role, name: f.name, args: f.args, lat: here.lat, lng: here.lng })).result; }
        catch (e) { result = { error: e.public || "The action failed" }; }
        active = Date.now();
        send(ws, { type: "tool", name: f.name, status: result?.error ? "failed" : "done", result });
        responses.push({ id: f.id, name: f.name, response: { result } });
      }
      session.sendToolResponse({ functionResponses: responses });
    }
  }
}

server.listen(port, "0.0.0.0", () => console.log(`Awaaz listening on ${port}`));
// Reading the tickets writes down any objection window that has lapsed, so closures happen without visitors.
setInterval(() => fetch(`http://127.0.0.1:${port}/api/stats`).catch(() => {}), 60 * 60_000).unref();
