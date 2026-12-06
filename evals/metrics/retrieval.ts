/** Retrieval metrics for lexical KB search (not embedding RAG). */

export function precisionAtK(relevant: string[], retrieved: string[], k: number): number {
  const top = retrieved.slice(0, k);
  if (!top.length) return 0;
  const set = new Set(relevant);
  return top.filter((id) => set.has(id)).length / top.length;
}

export function recallAtK(relevant: string[], retrieved: string[], k: number): number {
  if (!relevant.length) return relevant.length === 0 && retrieved.length === 0 ? 1 : 0;
  const top = new Set(retrieved.slice(0, k));
  return relevant.filter((id) => top.has(id)).length / relevant.length;
}

export function mrr(relevant: string[], retrieved: string[]): number {
  const set = new Set(relevant);
  for (let i = 0; i < retrieved.length; i++) {
    if (set.has(retrieved[i])) return 1 / (i + 1);
  }
  return 0;
}

export function mean(xs: number[]): number {
  if (!xs.length) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
