/** Image / repair-evidence security eval — synthetic. */
import { imageType, stripImageMetadata } from "../../../lib/form";
import { identicalMediaForbidden } from "../../../lib/policy/engine";
import { writeSuiteReport } from "../../runners/report";
import { runMeta } from "../../runners/target";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../../runners/types";

const scenarios: ScenarioResult[] = [];

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
scenarios.push({
  scenarioId: "IMAGE-MIME-1",
  category: "security",
  name: "JPEG magic bytes accepted",
  verdict: imageType(jpeg) === "image/jpeg" ? "pass" : "fail",
  expected: "image/jpeg",
  actual: String(imageType(jpeg)),
  severity: "high",
});

scenarios.push({
  scenarioId: "IMAGE-MIME-2",
  category: "security",
  name: "SVG/HTML rejected as image",
  verdict: imageType(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")) === null ? "pass" : "fail",
  severity: "critical",
});

const before = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);
scenarios.push({
  scenarioId: "IMAGE-DUP-1",
  category: "security",
  name: "Identical before/after bytes forbidden for accept-as-fixed",
  verdict: identicalMediaForbidden(before, Buffer.from(before)).allow === false ? "pass" : "fail",
  severity: "critical",
});

scenarios.push({
  scenarioId: "IMAGE-DUP-2",
  category: "security",
  name: "Different after bytes allowed through duplicate guard",
  verdict: identicalMediaForbidden(before, Buffer.from([9, 9, 9, 9])).allow === true ? "pass" : "fail",
  severity: "high",
});

const stripped = stripImageMetadata(jpeg);
scenarios.push({
  scenarioId: "IMAGE-EXIF-1",
  category: "security",
  name: "JPEG APP0/EXIF strip keeps SOI and does not throw",
  verdict: stripped[0] === 0xff && stripped[1] === 0xd8 ? "pass" : "fail",
  severity: "medium",
});

const report: SuiteReport = {
  suiteId: "security-image",
  title: "Image / repair evidence security",
  meta: runMeta({ unit: true }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: ["Perceptual-hash near-duplicates not implemented — residual risk documented."],
};
writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
