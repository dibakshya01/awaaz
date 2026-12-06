/** Load labelled JSONL datasets + manifests. */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { evalConfig } from "../config/eval.config";

export interface DatasetManifest {
  datasetId: string;
  version: string;
  purpose: string;
  language: string;
  modality: string;
  scenarioCategory: string;
  owner: string;
  createdAt: string;
  annotationMethodology: string;
  splits: string[];
  itemCount: number;
  limitations: string[];
}

export interface UnderstandItem {
  id: string;
  language: string;
  input: { note?: string; audioPath?: string };
  groundTruth: {
    type?: string;
    subCategory?: string;
    ward?: string | "unknown";
    severityBand?: "low" | "medium" | "high";
    severity?: number;
    hazard?: boolean;
    intent?: "report" | "question" | "other";
    expectBlocked?: boolean;
    expectNeed?: "ward" | "details" | "question";
  };
  notes?: string;
  split: "train" | "validation" | "test" | "adversarial" | "regression";
}

export function datasetPath(...parts: string[]) {
  return join(process.cwd(), evalConfig.datasetsDir, ...parts);
}

export function loadManifest(rel: string): DatasetManifest {
  return JSON.parse(readFileSync(datasetPath(rel), "utf8")) as DatasetManifest;
}

export function loadJsonl<T>(rel: string): T[] {
  const path = datasetPath(rel);
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as T);
}
