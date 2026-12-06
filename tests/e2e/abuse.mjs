// Hostile requests against a running server. Every line states what must happen.
const BASE = process.env.BASE || "http://localhost:3210";
let pass = 0, fail = 0;
const cid = (n) => `abuse-citizen-${String(n).padStart(8, "0")}`;
async function expect(name, want, path, init = {}) {
  const r = await fetch(BASE + path, init).catch((e) => ({ status: 0, text: async () => e.message }));
  const body = await r.text();
  const ok = [want].flat().includes(r.status) && !/\bat \S+ \(.*:\d+:\d+\)|node_modules/.test(body);
  ok ? pass++ : fail++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name} -> ${r.status}${ok ? "" : " wanted " + want + " " + body.slice(0, 200)}`);
  return { status: r.status, body, headers: r.headers };
}
const j = (body, headers = {}) => ({ method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const form = (o, headers = {}) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, ...(Array.isArray(v) ? v : [v])); return { method: "POST", headers, body: f }; };
const me = { "x-citizen-id": cid(1) };

for (const p of ["/api/dashboard/leadership", "/api/metrics", "/api/ticket/AW-0000000000", "/api/ticket/AW-0000000000/media", "/api/campaigns/VC-0000000000"]) await expect(`anonymous ${p}`, 401, p);
for (const [m, q] of [["GET", ""], ["POST", ""], ["PATCH", ""], ["DELETE", "?id=KB-manhole"]]) await expect(`anonymous knowledge ${m}`, 401, "/api/knowledge" + q, { method: m, headers: { "content-type": "application/json" }, body: m === "GET" || m === "DELETE" ? undefined : "{}" });
await expect("cross-site knowledge write", [401, 403], "/api/knowledge", j({ title: "x", body: "y" }, { origin: "https://evil.example" }));
await expect("anonymous status change", 401, "/api/ticket/AW-0000000000/status", form({ to: "Closed" }));
await expect("anonymous campaign launch", 401, "/api/campaigns", j({ title: "x", goal: "y", ward: "All wards" }));
await expect("forged session cookie", 401, "/api/dashboard/leadership", { headers: { cookie: "awaaz_session=" + Buffer.from(JSON.stringify({ role: "officer", exp: 9e12 })).toString("base64url") + ".forged" } });
await expect("cross-site login", 403, "/api/auth", j({ action: "demo", role: "officer" }, { origin: "https://evil.example" }));
await expect("cross-site petition", 403, "/api/petition", j({ area: "Qa Evil" }, { origin: "https://evil.example" }));
await expect("internal voice tool from outside", 404, "/api/live/tool", j({ role: "officer", name: "move_ticket", args: {} }, { "x-internal": "guess" }));
await expect("internal voice session from outside", 404, "/api/live/session", j({ role: "officer" }));
await expect("internal metric injection", 404, "/api/live/metric", j({ latencyMs: 1 }));
await expect("report without identity", 400, "/api/grievance", form({ note: "pothole", severity: "3", ward: "Behala" }));
await expect("report with bad severity", [200, 400], "/api/grievance", form({ note: "pothole", severity: "99", ward: "Behala" }, me)).then((r) => { if (r.status === 200 && !/Severity must be/.test(r.body)) { fail++; console.log("FAIL  severity 99 accepted"); } });
await expect("wrong upload type", 415, "/api/grievance", form({ severity: "3", ward: "Behala", audio: [new Blob(["<script>"], { type: "text/html" }), "x.html"] }, me));
await expect("svg as photo", 415, "/api/grievance", form({ severity: "3", ward: "Behala", note: "x", image: [new Blob(["<svg/>"], { type: "image/svg+xml" }), "x.svg"] }, me));
await expect("html disguised as a photo", 415, "/api/grievance", form({ severity: "3", ward: "Behala", note: "x", image: [new Blob(["<script>alert(1)</script>"], { type: "image/png,text/html" }), "x.png"] }, me));
await expect("oversized json", 413, "/api/lead", j({ message: "x".repeat(40_000) }));
await expect("oversized upload", [413, 415], "/api/grievance", form({ severity: "3", ward: "Behala", audio: [new Blob([new Uint8Array(15_000_000)], { type: "audio/wav" }), "big.wav"] }, me));
await expect("area with markup", 400, "/api/coverage?area=" + encodeURIComponent("<img src=x onerror=alert(1)>"));
await expect("area with path", 400, "/api/coverage?area=" + encodeURIComponent("../../accounts"));
await expect("petition for onboarded area", 409, "/api/petition", j({ area: "Behala" }));
await expect("petition path traversal", [400, 404], "/api/petition/..%2F..%2Faccounts");
await expect("unknown petition", 404, "/api/petition/qa-does-not-exist");
await expect("lead without consent", 400, "/api/lead", j({ name: "a", organisation: "b", area: "c", email: "a@qa.example.com" }));
await expect("lead header injection email", 400, "/api/lead", j({ name: "a", organisation: "b", area: "c", email: "a@qa.example.com\r\nBcc: x@y.z", consent: true }));
await expect("leads cannot be read", 405, "/api/lead");
const LOCAL = /\/\/(localhost|127\.0\.0\.1)(:|$)/.test(BASE);
if (LOCAL) {
await expect("officer self-registration without code", 403, "/api/auth", j({ action: "register", role: "officer", name: "x", org: "y", email: "o@qa.example.com", password: "password-123", activation: "nope" }));
await expect("weak password", 400, "/api/auth", j({ action: "register", role: "citizen", name: "x", email: "w@qa.example.com", password: "123" }));
await expect("unknown login", 401, "/api/auth", j({ action: "login", role: "citizen", email: "nobody@qa.example.com", password: "password-123" }));
}
await expect("garbage google credential", [400, 401], "/api/auth", j({ action: "google", role: "officer", credential: "aaa.bbb.ccc" }));
await expect("malformed json", [400, 401], "/api/auth", j("{not json"));
// The demo officer is one click for everyone, by design. It can only reach the demo Control Room, and never real accounts.
const openDemo = await expect("demo officer is open to everyone (no code)", 200, "/api/auth", j({ action: "demo", role: "officer" }, me));
const officerCookie = (openDemo.headers.get("set-cookie") || "").split(";")[0];
await expect("forged pass cookie changes nothing", 200, "/api/auth", j({ action: "demo", role: "officer" }, { ...me, cookie: "awaaz_pass=9999999999999.forged" }));
await expect("demo officer session reads the queue", 200, "/api/tickets", { headers: { cookie: officerCookie, ...me } });
await expect("officer cannot register without an activation code", 403, "/api/auth", j({ action: "register", role: "officer", name: "x", org: "y", email: "o2@qa.example.com", password: "password-123", activation: "nope" }));
// The floating guide
await expect("guide: cross-site request", 403, "/api/assist", form({ mode: "citizen" }, { ...me, origin: "https://evil.example" }));
await expect("guide: no recording", 400, "/api/assist", form({ mode: "citizen", lang: "en" }, me));
await expect("guide: html disguised as audio", 415, "/api/assist", form({ audio: [new Blob(["<script>alert(1)</script>"], { type: "audio/wav" }), "x.wav"] }, me));
await expect("guide: confirm of an unknown action", 400, "/api/assist/confirm", j({ name: "drop_database", args: {} }, me));
await expect("guide: confirm cross-site", 403, "/api/assist/confirm", j({ name: "file_report", args: {} }, { ...me, origin: "https://evil.example" }));
const spoof = await expect("guide: officer action claimed without an officer session", 200, "/api/assist/confirm", j({ name: "move_ticket", mode: "officer", args: { ticket_id: "AW-0000000000", to: "Resolved" } }, me));
if (!/not available|error|did not work/i.test(spoof.body)) { fail++; console.log("FAIL  a citizen could run an officer action through the guide: " + spoof.body.slice(0, 160)); }
const demo = await expect("demo citizen session", 200, "/api/auth", j({ action: "demo", role: "citizen" }, me));
const citizen = { cookie: (demo.headers.get("set-cookie") || "").split(";")[0], ...me };
if (!/HttpOnly/.test(demo.headers.get("set-cookie") || "")) { fail++; console.log("FAIL  cookie not HttpOnly"); }
await expect("citizen cannot open officer data", 401, "/api/dashboard/leadership", { headers: citizen });
await expect("object to someone else's ticket", [403, 404], "/api/ticket/AW-0000000000/object", j({ reason: "x" }, me));
await expect("the old citizen-close route is gone", 404, "/api/ticket/AW-0000000000/confirm", j({ fixed: true }, me));
const pulse = await expect("public pulse", 200, "/api/dashboard/citizen");
for (const leak of ["citizenHash", "transcript", "email", "media"]) if (pulse.body.includes(`"${leak}"`)) { fail++; console.log("FAIL  public pulse leaks " + leak); }
const camps = await expect("public campaigns", 200, "/api/campaigns");
if (/"synthesis"|"goal"/.test(camps.body)) { fail++; console.log("FAIL  public campaigns leak officer fields"); }
await expect("public stats", 200, "/api/stats");
if (LOCAL) { let limited = false; for (let i = 0; i < 12; i++) { const r = await fetch(BASE + "/api/auth", j({ action: "login", role: "officer", email: "n@qa.example.com", password: "password-123" })); if (r.status === 429) limited = true; }
limited ? (pass++, console.log("pass  password guessing is rate limited")) : (fail++, console.log("FAIL  no rate limit on login")); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
