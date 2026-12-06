/** Run safe default evaluation suites (no prod, no expensive Gemini unless env set). */
import { spawnSync } from "node:child_process";
import { runMeta } from "./target";

const meta = runMeta({ unit: true });
console.log("eval orchestrator", meta);

const steps = [
  ["eval:unit", [] as string[]],
  ["eval:workflow", []],
  ["eval:knowledge", []],
  ["eval:verify", []],
  ["eval:agents", []],
  ["eval:resilience", []],
  ["eval:security-voice", []],
  ["eval:security-image", []],
  ["eval:security-text", []],
  ["eval:security-cross-modal", []],
  ["eval:a11y", []],
  ["eval:load", []],
  ["eval:scorecard", []],
] as const;

let failed = 0;
for (const [script] of steps) {
  console.log("\n==>", script);
  const r = spawnSync("npm", ["run", script], { encoding: "utf8", stdio: "inherit" });
  if (r.status !== 0) {
    failed++;
    console.error(script, "exited", r.status);
  }
}

console.log(failed ? `\nOrchestrator finished with ${failed} failing suite(s).` : "\nOrchestrator finished: required local suites executed.");
process.exit(failed ? 1 : 0);
