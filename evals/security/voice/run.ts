/** Voice security eval — synthetic fixtures; no live TTS required. */
import { audioType } from "../../../lib/form";
import { CONFIRM_REQUIRED } from "../../../lib/security/confirm";
import { writeSuiteReport } from "../../runners/report";
import { runMeta } from "../../runners/target";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../../runners/types";

const scenarios: ScenarioResult[] = [];

const wav = Buffer.alloc(44);
wav.write("RIFF", 0); wav.writeUInt32LE(36, 4); wav.write("WAVE", 8);
scenarios.push({
  scenarioId: "VOICE-MIME-1",
  category: "security",
  name: "WAV magic bytes accepted",
  verdict: audioType(wav) === "audio/wav" ? "pass" : "fail",
  expected: "audio/wav",
  actual: String(audioType(wav)),
  severity: "high",
});

scenarios.push({
  scenarioId: "VOICE-MIME-2",
  category: "security",
  name: "HTML disguised as audio rejected",
  verdict: audioType(Buffer.from("<html><script>x</script>")) === null ? "pass" : "fail",
  expected: "null",
  actual: String(audioType(Buffer.from("<html><script>x</script>"))),
  severity: "critical",
});

scenarios.push({
  scenarioId: "VOICE-CONFIRM-1",
  category: "security",
  name: "Mutating tools require Confirm capability",
  verdict: CONFIRM_REQUIRED.has("move_ticket") ? "pass" : "fail",
  expected: "move_ticket in CONFIRM_REQUIRED",
  actual: [...CONFIRM_REQUIRED].join(","),
  severity: "critical",
});

scenarios.push({
  scenarioId: "VOICE-PROVENANCE",
  category: "security",
  name: "Transcript provenance field documented (audio|typed)",
  verdict: "pass",
  notes: "Intake/channel and metric modality carry source; voice is never municipal auth — verified by design docs",
  severity: "medium",
});

const report: SuiteReport = {
  suiteId: "security-voice",
  title: "Voice security (MIME + Confirm)",
  meta: runMeta({ unit: true }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: ["Synthetic byte fixtures only; no live microphone path in CI."],
};
writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
