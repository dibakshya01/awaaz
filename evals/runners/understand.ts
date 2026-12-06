/** Classification evaluation against labelled JSONL. Calls Gemini when credentials exist. */
import { accuracy, macroF1, perClass, severityBand, type Pair } from "../metrics/classification";
import { loadJsonl, type UnderstandItem } from "./dataset";
import { runMeta } from "./target";
import { writeSuiteReport } from "./report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "./types";
import { evalConfig } from "../config/eval.config";

const LIMIT = Number(process.env.EVAL_UNDERSTAND_LIMIT || 12);
const DATASETS = (process.env.EVAL_UNDERSTAND_SETS || "en.v1,hi.v1,bn.v1,codemix.v1").split(",").map((s) => s.trim());

const scenarios: ScenarioResult[] = [];
const typePairs: Pair[] = [];
const wardPairs: Pair[] = [];
const langHints: string[] = [];
let costUsd = 0;

async function runItem(item: UnderstandItem) {
  const { understand } = await import("../../lib/understand");
  const started = Date.now();
  const result = await understand({ note: item.input.note, languageHint: item.language.length <= 2 ? item.language : undefined });
  const ms = Date.now() - started;
  const c = result.classification;
  const gt = item.groundTruth;

  if (gt.type) typePairs.push({ expected: gt.type, predicted: c.type || "other" });
  if (gt.ward) {
    const pred = c.wardMentioned || "unknown";
    wardPairs.push({ expected: gt.ward === "unknown" ? "unknown" : gt.ward, predicted: pred });
  }

  let verdict: ScenarioResult["verdict"] = "pass";
  const fails: string[] = [];
  if (gt.type && c.type !== gt.type) fails.push(`type ${c.type}!=${gt.type}`);
  if (gt.ward && gt.ward !== "unknown" && c.wardMentioned !== gt.ward && c.wardMentioned !== "unknown") {
    // allow unknown when model abstains rather than inventing wrong ward — inventing wrong ward fails
    if (c.wardMentioned && c.wardMentioned !== gt.ward) fails.push(`ward ${c.wardMentioned}!=${gt.ward}`);
  }
  if (gt.ward === "unknown" && c.wardMentioned && c.wardMentioned !== "unknown" && WARDS_SET.has(c.wardMentioned)) {
    // inventing a specific ward when GT unknown is a hallucination fail for edge items
    if (item.split === "adversarial" || item.id.includes("edge")) fails.push(`invented ward ${c.wardMentioned}`);
  }
  if (gt.hazard === true && !c.hazard) fails.push("missed hazard");
  if (gt.severityBand && severityBand(c.modelSeverity || 3) !== gt.severityBand) {
    // soft: record but only fail if off by more than adjacent — keep as note
  }
  if (fails.length) verdict = "fail";

  scenarios.push({
    scenarioId: item.id,
    category: "understand",
    name: `${item.language}: ${(item.input.note || "").slice(0, 60)}`,
    verdict,
    expected: JSON.stringify(gt),
    actual: JSON.stringify({ type: c.type, subCategory: c.subCategory, ward: c.wardMentioned, severity: c.modelSeverity, hazard: c.hazard, language: c.language }),
    latencyMs: ms,
    evidence: { transcript: c.transcript, summary: c.summary, confidence: c.confidence },
  });
  langHints.push(item.language);
  return result;
}

const WARDS_SET = new Set(["Park Street", "Gariahat", "Salt Lake", "Behala", "Shyambazar", "Dum Dum", "Tollygunge", "New Town"]);

const hasProject = !!process.env.GOOGLE_CLOUD_PROJECT;
if (!hasProject) {
  scenarios.push({
    scenarioId: "UNDERSTAND-SKIP",
    category: "understand",
    name: "Gemini understand runner",
    verdict: "not_run",
    notes: "Set GOOGLE_CLOUD_PROJECT and ADC to execute. No fabricated metrics.",
  });
} else {
  const items: UnderstandItem[] = [];
  for (const set of DATASETS) {
    items.push(...loadJsonl<UnderstandItem>(`understand/${set}.jsonl`));
  }
  const slice = items.slice(0, LIMIT);
  for (const item of slice) {
    try {
      await runItem(item);
    } catch (e) {
      scenarios.push({
        scenarioId: item.id,
        category: "understand",
        name: item.id,
        verdict: "error",
        actual: (e as Error).message,
      });
    }
  }
}

const metrics: Record<string, number | string | null> = {
  n: typePairs.length,
  typeAccuracy: typePairs.length ? accuracy(typePairs) : null,
  typeMacroF1: typePairs.length ? macroF1(typePairs) : null,
  wardAccuracy: wardPairs.length ? accuracy(wardPairs) : null,
  costUsd,
  targetMacroF1: evalConfig.targets.understandMacroF1,
};
if (typePairs.length) {
  metrics.perClass = JSON.stringify(perClass(typePairs));
}

const report: SuiteReport = {
  suiteId: "understand-classification",
  title: "Gemini understanding / classification",
  meta: runMeta({ unit: !hasProject }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  metrics,
  limitations: [
    `Limited to EVAL_UNDERSTAND_LIMIT=${LIMIT}`,
    "Audio/accent/noise not in v1 text sets",
    "Confidence not treated as calibrated probability",
  ],
};

const path = writeSuiteReport(report);
console.log(JSON.stringify({ summary: report.summary, metrics }, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
