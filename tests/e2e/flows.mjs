// Browser flows at three screen sizes. Fails on page errors, 5xx responses or sideways scroll.
//   BASE=http://localhost:3210 ACTIVATION=<officer passcode> node tests/e2e/flows.mjs
// Creates records named "Qa ..." and accounts @qa.example.com; scripts/qa-cleanup.ts removes them.
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE || "http://localhost:3210", ACT = process.env.ACTIVATION || "";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SIZES = { desktop: [1440, 900, false], tablet: [820, 1180, true], phone: [390, 844, true] };
const run = Date.now().toString(36), results = [];
mkdirSync("test-output", { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function session(size) {
  const ctx = await browser.createBrowserContext(), p = await ctx.newPage();
  const [w, h, touch] = SIZES[size];
  await p.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch });
  if (process.env.PASS) await p.goto(`${BASE}/judge/${process.env.PASS}`, { waitUntil: "domcontentloaded" });
  const problems = [];
  p.on("pageerror", (e) => problems.push("pageerror " + e.message));
  p.on("response", (r) => r.status() >= 500 && problems.push(`${r.status()} ${r.url()}`));
  return { ctx, p, problems };
}
const text = (p) => p.evaluate(() => document.body.innerText);
const until = (p, re, ms = 45000) => p.waitForFunction((s) => new RegExp(s, "i").test(document.body.innerText), { timeout: ms }, re);
async function click(p, label) {
  await p.waitForFunction((t) => [...document.querySelectorAll("button,a")].some((e) => e.textContent.includes(t) && !e.disabled && e.offsetParent), { timeout: 20000 }, label);
  await p.evaluate((t) => { const e = [...document.querySelectorAll("button,a")].find((x) => x.textContent.includes(t) && !x.disabled && x.offsetParent); e.scrollIntoView({ block: "center" }); e.click(); }, label);
}
async function fill(p, label, value) {
  const h = await p.evaluateHandle((l) => [...document.querySelectorAll("label.field")].find((x) => x.firstChild.textContent.trim().startsWith(l))?.querySelector("input,textarea"), label);
  await h.asElement().type(value);
}
async function noSideways(p, where, problems) {
  const over = await p.evaluate(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll("main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 2) && !e.closest(".scroll,.samples,.worldmap,.transcript,.voices"); }).slice(0, 3).map((e) => e.tagName + "." + e.className?.baseVal === undefined ? e.tagName + "." + e.className : e.tagName); });
  if (over.length) problems.push(`overflow on ${where}: ${over.join(", ")}`);
}
async function test(size, name, fn) {
  const s = await session(size), t = Date.now();
  try { await fn(s); } catch (e) { s.problems.push("failed: " + e.message.split("\n")[0]); await s.p.screenshot({ path: `test-output/FAIL-${size}-${name}.png` }).catch(() => {}); }
  results.push({ size, name, ok: !s.problems.length, problems: s.problems });
  console.log(`${s.problems.length ? "FAIL" : "pass"}  ${size.padEnd(8)} ${name} (${Math.round((Date.now() - t) / 1000)}s) ${s.problems.join(" | ")}`);
  await s.ctx.close();
}

for (const size of (process.env.SIZES || "desktop,tablet,phone").split(",")) {
  await test(size, "every-page-renders", async ({ p, problems }) => {
    for (const u of ["/", "/login", "/login?as=officer", "/brochure", "/citizen", "/report", "/talk", "/pulse", "/campaigns", "/control"]) {
      const r = await p.goto(BASE + u, { waitUntil: "domcontentloaded" }); if (r.status() !== 200) problems.push(`${u} ${r.status()}`);
      await wait(u === "/pulse" || u === "/" ? 3000 : 1200);
      await noSideways(p, u, problems);
      await p.screenshot({ path: `test-output/${size}${u.replace(/\W+/g, "-")}.png`, fullPage: u !== "/control" });
    }
  });
  await test(size, "coverage-onboarded", async ({ p, problems }) => {
    await p.goto(BASE + "/", { waitUntil: "networkidle2" }); await p.type(".checker input", "park st"); await click(p, "Check my area");
    await until(p, "Park Street is on Awaaz"); await noSideways(p, "coverage-yes", problems);
  });
  await test(size, "official-requests-demo", async ({ p, problems }) => {
    await p.goto(BASE + "/", { waitUntil: "networkidle2" }); await p.type(".checker input", `Qa Nagar ${size}`); await click(p, "Check my area");
    await click(p, "interested in onboarding"); await click(p, "municipal official");
    await fill(p, "Your name", "Qa Official"); await fill(p, "Municipal organisation", "Qa Municipality"); await fill(p, "Official email", "official@qa.example.com");
    await p.$eval(".check input", (e) => e.click()); await click(p, "Request free demo"); await until(p, "Request received"); await noSideways(p, "lead", problems);
    await p.screenshot({ path: `test-output/${size}-lead.png` });
  });
  await test(size, "citizen-petition", async ({ p, problems }) => {
    const area = `Qa Colony ${run} ${size}`;
    await p.goto(BASE + "/", { waitUntil: "networkidle2" }); await p.type(".checker input", area); await click(p, "Check my area");
    await click(p, "interested in onboarding"); await click(p, "I’m a citizen"); await p.waitForFunction(() => location.pathname.startsWith("/areas/"), { timeout: 30000 }); await until(p, "Sign the petition");
    await click(p, "Sign the petition"); await until(p, "You have signed");
    await p.reload({ waitUntil: "networkidle2" }); await until(p, "You have signed"); if (!/\b1\b\s*signature/i.test(await text(p))) problems.push("signature count is not 1");
    if (!/Sample contact, not official/i.test(await text(p))) problems.push("contacts not labelled as sample");
    await noSideways(p, "petition", problems); await p.screenshot({ path: `test-output/${size}-petition.png`, fullPage: true });
    await p.goto(BASE + "/", { waitUntil: "networkidle2" }); await p.type(".checker input", area.toUpperCase()); await click(p, "Check my area"); await until(p, "already signed");
  });
  if (/\/\/(localhost|127\.0\.0\.1)[:\/]/.test(BASE + "/")) await test(size, "citizen-account-keeps-reports", async ({ p, problems }) => {
    const email = `c-${run}-${size}@qa.example.com`, pw = "qa-test-password-1";
    await p.goto(BASE + "/report", { waitUntil: "networkidle2" });
    await p.type("textarea", "Qa test: garbage has not been collected near the corner shop in Behala for four days."); await click(p, "Send report"); await p.waitForSelector(".result.ok", { timeout: 90000 });
    await p.goto(BASE + "/login?as=citizen", { waitUntil: "networkidle2" }); await click(p, "Create account");
    await fill(p, "Your name", "Qa Citizen"); await fill(p, "Email", email); await fill(p, "Password", pw); await p.click(".auth form button");
    await p.waitForFunction(() => location.pathname === "/citizen", { timeout: 20000 }); await p.goto(BASE + "/pulse", { waitUntil: "networkidle2" }); await until(p, "garbage");
    await click(p, "Log out"); await wait(1500);
    await p.goto(BASE + "/pulse", { waitUntil: "networkidle2" }); await wait(2500); if (await p.$(".progress")) problems.push("reports still visible after logout");
    await p.goto(BASE + "/login?as=citizen", { waitUntil: "networkidle2" }); await fill(p, "Email", email); await fill(p, "Password", "wrong-password-x"); await p.click(".auth form button"); await until(p, "Email or password is wrong");
    await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: "networkidle2" });
    await fill(p, "Email", email); await fill(p, "Password", pw); await p.click(".auth form button");
    await p.waitForFunction(() => location.pathname === "/citizen", { timeout: 20000 }); await p.goto(BASE + "/pulse", { waitUntil: "networkidle2" }); await p.waitForSelector(".progress", { timeout: 20000 });
  });
  await test(size, "hero-loop-officer-and-citizen", async ({ p, problems }) => {
    await p.goto(BASE + "/report", { waitUntil: "networkidle2" });
    await p.type("textarea", `Qa test ${size}: a deep pothole outside the library gate, bikes are skidding.`); await p.select(".two select", "Tollygunge"); await click(p, "Send report");
    await p.waitForSelector(".result.ok", { timeout: 90000 }); const id = (await text(p)).match(/AW-[A-F0-9]{10}/)[0];
    await noSideways(p, "report-result", problems);
    const o = await browser.createBrowserContext(), q = await o.newPage(); await q.setViewport({ width: SIZES[size][0], height: SIZES[size][1] });
    if (process.env.PASS) await q.goto(`${BASE}/judge/${process.env.PASS}`, { waitUntil: "domcontentloaded" });
    q.on("pageerror", (e) => problems.push("officer pageerror " + e.message)); q.on("response", (r) => r.status() >= 500 && problems.push(`officer ${r.status()} ${r.url()}`));
    await q.goto(BASE + "/login?as=officer", { waitUntil: "networkidle2" }); await click(q, "demo officer"); await q.waitForSelector(".matrix", { timeout: 30000 });
    await q.type(".queue-search", id);
    await q.waitForFunction((i) => [...document.querySelectorAll(".queue button")].some((b) => b.textContent.includes(i)), { timeout: 30000 }, id);
    await q.evaluate((i) => [...document.querySelectorAll(".queue button")].find((b) => b.textContent.includes(i)).click(), id);
    await q.waitForFunction((i) => document.querySelector(".detail h3")?.textContent.startsWith(i), { timeout: 20000 }, id);
    await noSideways(q, "control", problems); await q.screenshot({ path: `test-output/${size}-control-detail.png` });
    await click(q, "Mark in progress"); await until(q, "Citizen told"); await click(q, "Mark closed"); await q.waitForFunction(() => /open to objection/i.test(document.querySelector(".detail .state")?.textContent || ""), { timeout: 40000 });
    for (const tab of ["Metrics", "Knowledge base", "Voice campaigns", "Voice command"]) { await q.evaluate((t) => [...document.querySelectorAll(`button[data-tab="${t}"]`)].find((b) => b.offsetParent || b.closest(".tabbar")).click(), tab); await wait(1500); await noSideways(q, tab, problems); await q.screenshot({ path: `test-output/${size}-control-${tab.replace(/ /g, "-")}.png` }); }
    await o.close();
    await p.goto(BASE + "/pulse", { waitUntil: "networkidle2" }); await until(p, "hours left to object"); await click(p, "Object: not fixed"); await until(p, "In progress");
  });
}
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} flows passed`);
process.exit(bad.length ? 1 : 0);
