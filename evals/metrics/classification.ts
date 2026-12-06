/** Classification metrics: accuracy, precision, recall, F1, macro-F1, confusion. */

export type Label = string;

export interface Pair {
  expected: Label;
  predicted: Label;
}

export function accuracy(pairs: Pair[]): number {
  if (!pairs.length) return 0;
  return pairs.filter((p) => p.expected === p.predicted).length / pairs.length;
}

export function labelsOf(pairs: Pair[]): Label[] {
  return [...new Set(pairs.flatMap((p) => [p.expected, p.predicted]))].sort();
}

export function confusionMatrix(pairs: Pair[]): { labels: Label[]; matrix: number[][] } {
  const labels = labelsOf(pairs);
  const index = new Map(labels.map((l, i) => [l, i]));
  const matrix = labels.map(() => labels.map(() => 0));
  for (const p of pairs) {
    const r = index.get(p.expected)!;
    const c = index.get(p.predicted)!;
    matrix[r][c]++;
  }
  return { labels, matrix };
}

export function perClass(pairs: Pair[]): Record<Label, { precision: number; recall: number; f1: number; support: number }> {
  const labels = labelsOf(pairs);
  const out: Record<Label, { precision: number; recall: number; f1: number; support: number }> = {};
  for (const label of labels) {
    const tp = pairs.filter((p) => p.expected === label && p.predicted === label).length;
    const fp = pairs.filter((p) => p.expected !== label && p.predicted === label).length;
    const fn = pairs.filter((p) => p.expected === label && p.predicted !== label).length;
    const precision = tp + fp ? tp / (tp + fp) : 0;
    const recall = tp + fn ? tp / (tp + fn) : 0;
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
    out[label] = { precision, recall, f1, support: tp + fn };
  }
  return out;
}

export function macroF1(pairs: Pair[]): number {
  const pc = perClass(pairs);
  const vals = Object.values(pc).map((x) => x.f1);
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** Severity bands for calibration-friendly comparison. */
export function severityBand(n: number): "low" | "medium" | "high" {
  if (n <= 2) return "low";
  if (n === 3) return "medium";
  return "high";
}
