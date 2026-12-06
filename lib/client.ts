"use client";

export function citizenId(): string {
  let id = localStorage.getItem("awaaz_cid");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("awaaz_cid", id); }
  return id;
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, { ...init, headers: { "x-citizen-id": citizenId(), ...(init.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body as T;
}

/** Call inside a tap so later, unprompted lines are allowed to play (iPhone). */
export function unlockAudio() { const a = (player ??= new Audio()); a.src = SILENCE; a.play().catch(() => {}); }
export function playClip(url: string, after?: () => void) { const a = (player ??= new Audio()); a.onended = after ?? null; a.src = url; a.play().catch(() => after?.()); }
/** The spoken part of a recording: the quiet before and after is cut, because a long silence makes the model stop listening before the next turn. */
function voiced(pcm: Int16Array, rate: number): Int16Array {
  const loud = 500, pad = Math.round(rate * 0.2);
  let a = 0, z = pcm.length - 1;
  while (a < z && Math.abs(pcm[a]) < loud) a++;
  while (z > a && Math.abs(pcm[z]) < loud) z--;
  return z - a < rate * 0.2 ? pcm : pcm.subarray(Math.max(0, a - pad), Math.min(pcm.length, z + pad));
}
/** Several recordings from this app (16 kHz mono WAV) as one, with a short pause between, so a follow-up answer is heard together with what was said before. */
export async function joinWav(parts: Blob[], rate = 16000): Promise<Blob> {
  const gap = new Int16Array(rate * 0.4), chunks: Int16Array[] = [];
  for (const p of parts) { const b = await p.arrayBuffer(); if (chunks.length) chunks.push(gap); chunks.push(voiced(new Int16Array(b.slice(44, 44 + Math.floor((b.byteLength - 44) / 2) * 2)), rate)); }
  return wavBlob(chunks, rate);
}
export const hushAudio = () => player?.pause();

/** Fetch server-generated speech and play it. */
let player: HTMLAudioElement | undefined;
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
export async function playFrom(path: string) {
  // iPhone only lets audio start inside the tap, so unlock one element before the network wait.
  const a = (player ??= new Audio());
  a.src = SILENCE; a.play().catch(() => {});
  const res = await fetch(path, { headers: { "x-citizen-id": citizenId() } });
  if (!res.ok) throw new Error("Voice is not available right now");
  const url = URL.createObjectURL(await res.blob());
  a.src = url; a.onended = () => URL.revokeObjectURL(url);
  await a.play();
}

export function downsample(input: Float32Array, from: number, to = 16000): Int16Array {
  const ratio = from / to, n = Math.floor(input.length / ratio), out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio), b = Math.min(input.length, Math.floor((i + 1) * ratio));
    let s = 0; for (let k = a; k < b; k++) s += input[k];
    out[i] = Math.max(-1, Math.min(1, s / Math.max(1, b - a))) * 0x7fff;
  }
  return out;
}

export async function openMic(onPcm: (pcm: Int16Array, level: number) => void) {
  const ctx = new AudioContext(); // created inside the tap, before any await (required on iPhone)
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    await ctx.audioWorklet.addModule("/pcm-worklet.js");
  } catch (e) { ctx.close().catch(() => {}); throw e; }
  const node = new AudioWorkletNode(ctx, "tap");
  let pending: number[] = [];
  node.port.onmessage = (e: MessageEvent<Float32Array>) => {
    for (const v of e.data) pending.push(v);
    if (pending.length < ctx.sampleRate / 20) return; // ~50 ms frames
    const frame = Float32Array.from(pending); pending = [];
    const level = Math.sqrt(frame.reduce((a, v) => a + v * v, 0) / frame.length);
    onPcm(downsample(frame, ctx.sampleRate), level);
  };
  ctx.createMediaStreamSource(stream).connect(node);
  await ctx.resume();
  return () => { stream.getTracks().forEach((t) => t.stop()); node.disconnect(); ctx.close().catch(() => {}); };
}

/** 16 kHz mono WAV: the same bytes on every browser. */
export function wavBlob(chunks: Int16Array[], rate = 16000): Blob {
  const len = chunks.reduce((a, c) => a + c.length, 0);
  const buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, len * 2, true);
  let o = 44; for (const c of chunks) for (const s of c) { v.setInt16(o, s, true); o += 2; }
  return new Blob([buf], { type: "audio/wav" });
}

export async function shrinkImage(file: File, max = 1280): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not read that photo"))), "image/jpeg", 0.82));
}

export const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
export const ms = (v: number | null | undefined) => (v == null ? "–" : v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${Math.round(v)} ms`);
export const usd = (v: number) => `$${v < 0.01 ? v.toFixed(5) : v.toFixed(3)}`;
