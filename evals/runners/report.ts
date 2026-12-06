/** Write suite reports. Never invent metric values. */
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { evalConfig } from "../config/eval.config";
import type { SuiteReport } from "./types";

export function reportsRoot(cwd = process.cwd()) {
  return join(cwd, evalConfig.reportsDir);
}

export function writeSuiteReport(report: SuiteReport, cwd = process.cwd()): string {
  const root = reportsRoot(cwd);
  mkdirSync(root, { recursive: true });
  const name = `${report.suiteId}-${report.meta.startedAt.replace(/[:.]/g, "-")}.json`;
  const path = join(root, name);
  writeFileSync(path, JSON.stringify(report, null, 2));
  writeFileSync(join(root, `${report.suiteId}-latest.json`), JSON.stringify(report, null, 2));
  return path;
}

export function readLatestSuite(suiteId: string, cwd = process.cwd()): SuiteReport | null {
  const path = join(reportsRoot(cwd), `${suiteId}-latest.json`);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf8")) as SuiteReport;
}

export function listLatestReports(cwd = process.cwd()): SuiteReport[] {
  const root = reportsRoot(cwd);
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((f) => f.endsWith("-latest.json"))
    .map((f) => JSON.parse(readFileSync(join(root, f), "utf8")) as SuiteReport);
}

export function writeJson(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2));
}
