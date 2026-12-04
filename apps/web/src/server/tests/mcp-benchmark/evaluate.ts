/** Scores a ranker against the benchmark. Pure: the spec decides what to assert and print. */
import type { BenchmarkQuery } from './queries';

export interface Ranked {
  readonly id: string;
  /** `low` results do not count as a recommendation for an unsupported request. */
  readonly confidence?: string;
}

export interface Metrics {
  readonly answerable: number;
  readonly top1: number;
  readonly recall3: number;
  readonly mrr: number;
  readonly unsupported: number;
  readonly falsePositives: number;
  readonly failures: readonly { query: string; expect: readonly string[]; got: string[] }[];
}

export function evaluate(
  queries: readonly BenchmarkQuery[],
  rank: (query: string) => readonly Ranked[]
): Metrics {
  let answerable = 0;
  let top1 = 0;
  let recall = 0;
  let rr = 0;
  let unsupported = 0;
  let falsePositives = 0;
  const failures: Metrics['failures'][number][] = [];
  for (const q of queries) {
    const results = rank(q.query);
    const ids = results.map(r => r.id);
    if (!q.expect.length) {
      unsupported++;
      if (results.some(r => r.confidence !== 'low')) {
        falsePositives++;
        failures.push({ query: q.query, expect: q.expect, got: ids.slice(0, 3) });
      }
      continue;
    }
    answerable++;
    const first = q.expect.includes(ids[0]);
    const inTop3 = ids.slice(0, 3).some(id => q.expect.includes(id));
    const relevant = ids.findIndex(id => q.expect.includes(id) || q.accept?.includes(id));
    if (first) top1++;
    if (inTop3) recall++;
    if (relevant >= 0) rr += 1 / (relevant + 1);
    if (!first) failures.push({ query: q.query, expect: q.expect, got: ids.slice(0, 3) });
  }
  const ratio = (n: number) => (answerable ? n / answerable : 0);
  return {
    answerable,
    top1: ratio(top1),
    recall3: ratio(recall),
    mrr: ratio(rr),
    unsupported,
    falsePositives,
    failures,
  };
}
