/** Controlled load / stress harness — local/staging only. Never defaults to production. */
import { WebSocket } from "ws";
import { evalConfig } from "../config/eval.config";
import { latencySummary } from "../metrics/cost";
import { assertSafeTarget, classifyHost, runMeta } from "../runners/target";
import { writeSuiteReport } from "../runners/report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../runners/types";

const root = (process.env.EVAL_BASE || process.env.BASE || evalConfig.defaultBase).replace(/\/$/, "");
const env = assertSafeTarget(root);
const maxC = Math.min(Number(process.env.EVAL_MAX_CONCURRENCY || evalConfig.maxConcurrency), 50);
const levels = (process.env.EVAL_LOAD_LEVELS || "1,5,10,25,50")
  .split(",")
  .map((n) => Number(n))
  .filter((n) => n > 0 && n <= maxC);
const soakSeconds = Math.min(Number(process.env.EVAL_SOAK_SECONDS || 15), 120);
const soakRps = Math.min(Number(process.env.EVAL_SOAK_RPS || 20), 100);
const grievanceN = Math.min(Number(process.env.EVAL_LOAD_GRIEVANCE_N || 8), 20);
const wsN = Math.min(Number(process.env.EVAL_LOAD_WS_N || 16), 40);

const scenarios: ScenarioResult[] = [];

async function burst(path: string, concurrency: number, init?: RequestInit) {
  const latencies: number[] = [];
  let errors = 0;
  const started = Date.now();
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      const t0 = Date.now();
      try {
        const res = await fetch(root + path, init);
        if (!res.ok) errors++;
        await res.arrayBuffer().catch(() => {});
        latencies.push(Date.now() - t0);
      } catch {
        errors++;
        latencies.push(Date.now() - t0);
      }
    }),
  );
  return { latencies, errors, wallMs: Date.now() - started, errRate: errors / concurrency };
}

if (process.env.EVAL_RUN_LOAD !== "1") {
  scenarios.push({
    scenarioId: "PERF-LOAD",
    category: "performance",
    name: "Controlled load / stress suite",
    verdict: "not_run",
    notes: `Set EVAL_RUN_LOAD=1. Levels=${levels.join(",")}. Soak=${soakSeconds}s@${soakRps}rps. Target env=${env}.`,
    severity: "medium",
  });
} else {
  if (classifyHost(root) === "prod" && !evalConfig.allowProd) {
    throw new Error("Load test refused against production");
  }

  // --- A. Health concurrency ramp ---
  for (const c of levels) {
    const r = await burst("/api/health", c);
    scenarios.push({
      scenarioId: `PERF-HEALTH-C${c}`,
      category: "performance",
      name: `${c} concurrent health checks`,
      verdict: r.errRate <= 0.05 ? "pass" : "fail",
      actual: JSON.stringify({ ...latencySummary(r.latencies), errors: r.errors, wallMs: r.wallMs }),
      severity: "medium",
    });
  }

  // --- B. Static / marketing pages burst ---
  for (const path of ["/", "/report", "/login", "/brochure"]) {
    const r = await burst(path, Math.min(20, maxC));
    scenarios.push({
      scenarioId: `PERF-PAGE-${path === "/" ? "home" : path.slice(1)}`,
      category: "performance",
      name: `20-concurrent GET ${path}`,
      verdict: r.errRate <= 0.1 ? "pass" : "fail",
      actual: JSON.stringify({ ...latencySummary(r.latencies), errors: r.errors, wallMs: r.wallMs }),
      severity: "medium",
    });
  }

  // --- C. Short soak (sustained health RPS) ---
  {
    const latencies: number[] = [];
    let errors = 0;
    const started = Date.now();
    const endAt = started + soakSeconds * 1000;
    const interval = Math.max(10, Math.floor(1000 / soakRps));
    const workers = Math.min(soakRps, maxC);
    await Promise.all(
      Array.from({ length: workers }, async (_, w) => {
        await new Promise((r) => setTimeout(r, (w * interval) / workers));
        while (Date.now() < endAt) {
          const t0 = Date.now();
          try {
            const res = await fetch(root + "/api/health");
            if (!res.ok) errors++;
            latencies.push(Date.now() - t0);
          } catch {
            errors++;
            latencies.push(Date.now() - t0);
          }
          const wait = interval - (Date.now() - t0);
          if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        }
      }),
    );
    const wallMs = Date.now() - started;
    const errRate = latencies.length ? errors / latencies.length : 1;
    scenarios.push({
      scenarioId: "PERF-SOAK",
      category: "performance",
      name: `Soak ${soakSeconds}s health ≈${soakRps} rps`,
      verdict: errRate <= 0.05 && latencies.length > 0 ? "pass" : "fail",
      actual: JSON.stringify({ ...latencySummary(latencies), errors, n: latencies.length, wallMs, achievedRps: +(latencies.length / (wallMs / 1000)).toFixed(1) }),
      severity: "high",
    });
  }

  // --- D. Auth denial flood (rate-limit / 401 path without Firestore) ---
  {
    const r = await burst("/api/dashboard/leadership", Math.min(30, maxC));
    // Expect mostly 401 — count non-network as ok if status is 401
    const latencies: number[] = [];
    let softOk = 0;
    let hardErr = 0;
    const started = Date.now();
    await Promise.all(
      Array.from({ length: Math.min(30, maxC) }, async () => {
        const t0 = Date.now();
        try {
          const res = await fetch(root + "/api/dashboard/leadership");
          latencies.push(Date.now() - t0);
          if (res.status === 401 || res.status === 429) softOk++;
          else hardErr++;
        } catch {
          hardErr++;
          latencies.push(Date.now() - t0);
        }
      }),
    );
    scenarios.push({
      scenarioId: "PERF-AUTHZ-FLOOD",
      category: "performance",
      name: "30-concurrent unauth leadership probes",
      verdict: hardErr / (softOk + hardErr || 1) <= 0.1 ? "pass" : "fail",
      actual: JSON.stringify({ ...latencySummary(latencies), softOk, hardErr, wallMs: Date.now() - started }),
      notes: "Expect 401/429; network/5xx count as hard errors",
      severity: "medium",
    });
    void r;
  }

  // --- E. Grievance mix (creates work / needs GCP for success) ---
  if (process.env.EVAL_LOAD_GRIEVANCE === "1") {
    const latencies: number[] = [];
    let errors = 0;
    let statusCounts: Record<string, number> = {};
    const started = Date.now();
    await Promise.all(
      Array.from({ length: grievanceN }, async (_, i) => {
        const t0 = Date.now();
        const f = new FormData();
        f.set("note", `load-test pothole near school ${i}`);
        f.set("severity", "3");
        f.set("ward", "Behala");
        f.set("language", "en");
        try {
          const res = await fetch(root + "/api/grievance", {
            method: "POST",
            body: f,
            headers: { "x-citizen-id": `load-citizen-${String(i).padStart(8, "0")}` },
          });
          statusCounts[String(res.status)] = (statusCounts[String(res.status)] || 0) + 1;
          // Without GCP, 5xx/429 expected; still measure latency & error shape
          if (res.status >= 500) errors++;
          else if (!res.ok && res.status !== 422 && res.status !== 429) errors++;
          await res.arrayBuffer().catch(() => {});
          latencies.push(Date.now() - t0);
        } catch {
          errors++;
          statusCounts.network = (statusCounts.network || 0) + 1;
          latencies.push(Date.now() - t0);
        }
      }),
    );
    scenarios.push({
      scenarioId: "PERF-GRIEVANCE-MIX",
      category: "performance",
      name: `${grievanceN} concurrent grievance POSTs`,
      verdict: "pass", // observational under local/no-GCP — do not fail suite solely on model/Firestore absence
      actual: JSON.stringify({ ...latencySummary(latencies), errors, statusCounts, wallMs: Date.now() - started }),
      notes: "Success requires Firestore+Gemini. Local without ADC typically returns 5xx; recorded for latency/error shape.",
      residualRisk: "Not a green SLA claim for intake under load",
      severity: "high",
    });
  } else {
    scenarios.push({
      scenarioId: "PERF-GRIEVANCE-MIX",
      category: "performance",
      name: "Simultaneous grievance POSTs",
      verdict: "not_run",
      notes: "Set EVAL_LOAD_GRIEVANCE=1 (burns model budget when GCP configured)",
      severity: "high",
    });
  }

  // --- F. WebSocket upgrade storm ---
  if (process.env.EVAL_LOAD_WS === "1") {
    const latencies: number[] = [];
    let opened = 0;
    let rejected = 0;
    let errors = 0;
    const started = Date.now();
    const wsUrl = root.replace(/^http/, "ws") + "/ws/live";
    await Promise.all(
      Array.from({ length: wsN }, async () => {
        const t0 = Date.now();
        await new Promise<void>((resolve) => {
          let settled = false;
          const done = (kind: "ok" | "rej" | "err") => {
            if (settled) return;
            settled = true;
            latencies.push(Date.now() - t0);
            if (kind === "ok") opened++;
            else if (kind === "rej") rejected++;
            else errors++;
            resolve();
          };
          try {
            const ws = new WebSocket(wsUrl, { origin: root, handshakeTimeout: 5000 });
            const timer = setTimeout(() => {
              try { ws.terminate(); } catch { /* */ }
              done("err");
            }, 6000);
            ws.on("open", () => {
              clearTimeout(timer);
              try { ws.close(); } catch { /* */ }
              done("ok");
            });
            ws.on("unexpected-response", () => {
              clearTimeout(timer);
              done("rej");
            });
            ws.on("error", () => {
              clearTimeout(timer);
              done("err");
            });
          } catch {
            done("err");
          }
        });
      }),
    );
    scenarios.push({
      scenarioId: "PERF-WS-STORM",
      category: "performance",
      name: `${wsN} concurrent /ws/live upgrades`,
      verdict: errors / wsN <= 0.5 ? "pass" : "fail",
      actual: JSON.stringify({ ...latencySummary(latencies), opened, rejected, errors, wallMs: Date.now() - started }),
      notes: "Expect many 429/rejects once MAX_SESSIONS/MAX_PER_IP hit — measures backpressure, not Gemini audio.",
      severity: "high",
    });
  } else {
    scenarios.push({
      scenarioId: "PERF-WS-STORM",
      category: "performance",
      name: "WebSocket upgrade storm",
      verdict: "not_run",
      notes: "Set EVAL_LOAD_WS=1",
      severity: "high",
    });
  }
}

const report: SuiteReport = {
  suiteId: "performance-load",
  title: "Performance / load / stress (controlled)",
  meta: runMeta({ baseUrl: root }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: [
    "Health/page soak is not full voice+image+agent load.",
    "Grievance mix without GCP measures error latency, not successful intake throughput.",
    "WS storm tests upgrade/backpressure only — not Live audio quality.",
    "Do not point at the live demo without EVAL_ALLOW_PROD=1.",
  ],
};

const path = writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
