import { describe, expect, it } from "vitest";
import { accuracy, confusionMatrix, macroF1, perClass } from "../evals/metrics/classification";
import { mean, mrr, precisionAtK, recallAtK } from "../evals/metrics/retrieval";
import { assertClosedLoop } from "../evals/assertions/lifecycle";
import { classifyHost } from "../evals/runners/target";

describe("eval classification metrics", () => {
  const pairs = [
    { expected: "road", predicted: "road" },
    { expected: "road", predicted: "drainage" },
    { expected: "water", predicted: "water" },
    { expected: "water", predicted: "water" },
  ];
  it("computes accuracy and macro F1", () => {
    expect(accuracy(pairs)).toBe(0.75);
    expect(macroF1(pairs)).toBeGreaterThan(0);
  });
  it("builds a confusion matrix", () => {
    const { labels, matrix } = confusionMatrix(pairs);
    expect(labels).toContain("road");
    expect(matrix.length).toBe(labels.length);
  });
  it("reports per-class support", () => {
    expect(perClass(pairs).water.support).toBe(2);
  });
});

describe("eval retrieval metrics", () => {
  it("precision/recall@k and MRR", () => {
    expect(precisionAtK(["KB-a"], ["KB-a", "KB-b"], 3)).toBe(0.5);
    expect(recallAtK(["KB-a", "KB-b"], ["KB-a"], 3)).toBe(0.5);
    expect(mrr(["KB-b"], ["KB-a", "KB-b"])).toBe(0.5);
    expect(mean([1, 0.5])).toBe(0.75);
  });
});

describe("eval lifecycle assertions", () => {
  it("closed loop has no failures", () => expect(assertClosedLoop()).toEqual([]));
});

describe("eval target guards", () => {
  it("classifies localhost and live host", () => {
    expect(classifyHost("http://127.0.0.1:3000")).toBe("local");
    expect(classifyHost("https://awaaz-912923310481.asia-south1.run.app")).toBe("prod");
    expect(classifyHost("https://awaaz-staging.example.run.app")).toBe("staging");
  });
});
