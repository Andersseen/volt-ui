import { describe, expect, it } from 'vitest';
import { findComponents, notProvided } from '../../routes/mcp';
import { RESPONSIBILITIES } from '../../routes/mcp/responsibilities.generated';
import { COMPONENT_CUES, COMPOSITION_CUES } from '../../routes/mcp/intent-vocabulary';
import {
  COMPOSITIONS,
  STARTERS,
} from '../../../../../../packages/shared/lib/compositions.generated';
import { findCompositions } from '../../routes/mcp/compositions';
import { evaluate, type Metrics, type Ranked } from './evaluate';
import {
  COMPONENT_QUERIES,
  COMPOSITION_QUERIES,
  LATE_COMPONENT_QUERIES,
  ROUND_TWO_QUERIES,
  type BenchmarkQuery,
} from './queries';

const components = (query: string): Ranked[] =>
  findComponents(query, { limit: 10 }).map(r => ({
    id: r.key,
    confidence: (r as { confidence?: string }).confidence,
  }));
const compositions = (query: string): Ranked[] =>
  findCompositions({ intent: query, limit: 10 }).map(r => ({
    id: r.id,
    confidence: (r as { confidence?: string }).confidence,
  }));

const split = (queries: readonly BenchmarkQuery[], name: 'dev' | 'holdout') =>
  queries.filter(q => q.split === name);

function report(label: string, m: Metrics, failures: boolean) {
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  console.log(
    `${label}: n=${m.answerable} top1=${pct(m.top1)} recall@3=${pct(m.recall3)} mrr=${m.mrr.toFixed(3)} falsePositives=${m.falsePositives}/${m.unsupported}` +
      (failures
        ? m.failures.map(f => `\n  - "${f.query}" want ${f.expect} got ${f.got}`).join('')
        : '')
  );
}

describe('MCP discovery benchmark', () => {
  it('reports the scores', () => {
    const verbose = !!process.env['MCP_BENCH'];
    for (const [name, queries, rank] of [
      ['components', COMPONENT_QUERIES, components],
      ['compositions', COMPOSITION_QUERIES, compositions],
    ] as const) {
      report(`${name} dev`, evaluate(split(queries, 'dev'), rank), verbose);
      report(
        `${name} holdout`,
        evaluate(split(queries, 'holdout'), rank),
        process.env['MCP_BENCH'] === 'holdout'
      );
      report(`${name} all`, evaluate(queries, rank), false);
    }
    report('components round 2 (dev)', evaluate(ROUND_TWO_QUERIES, components), verbose);
    report('components late', evaluate(LATE_COMPONENT_QUERIES, components), false);
  });

  it('covers at least sixty distinct component queries', () => {
    expect(COMPONENT_QUERIES.length).toBeGreaterThanOrEqual(60);
  });

  // Floors for the queries the ranker is tuned on and the first holdout: a regression guard, not a
  // claim about unseen wording (the `late` set is reported, never asserted — asserting it would
  // invite tuning to it).
  it.each([
    ['components', COMPONENT_QUERIES, components],
    ['compositions', COMPOSITION_QUERIES, compositions],
  ] as const)('%s meet the relevance targets', (_name, queries, rank) => {
    const m = evaluate(queries, rank);
    expect(m.top1).toBeGreaterThanOrEqual(0.9);
    expect(m.recall3).toBeGreaterThanOrEqual(0.95);
    expect(m.falsePositives).toBeLessThanOrEqual(1);
  });

  it('answers the audit case with Combobox first', () => {
    expect(findComponents('searchable select in a form')[0]).toMatchObject({
      key: 'combobox',
      confidence: 'high',
    });
  });

  it('puts every component first for its own key and title', () => {
    for (const [key, { title }] of Object.entries(RESPONSIBILITIES)) {
      for (const name of [key, title]) {
        expect(findComponents(name)[0]?.key, name).toBe(key);
      }
    }
  });

  it('returns nothing, and says why, for a responsibility Volt does not have', () => {
    expect(findComponents('line chart of monthly revenue')).toEqual([]);
    expect(notProvided('line chart of monthly revenue')).toMatch(/no chart/);
  });

  it('is deterministic', () => {
    const query = 'choose several predefined tags';
    expect(findComponents(query)).toEqual(findComponents(query));
  });

  it('only has vocabulary for components and compositions that exist', () => {
    for (const key of Object.keys(COMPONENT_CUES)) expect(RESPONSIBILITIES).toHaveProperty(key);
    const ids = new Set([...COMPOSITIONS, ...STARTERS].map(c => c.id));
    for (const id of Object.keys(COMPOSITION_CUES)) expect(ids, id).toContain(id);
  });

  it('has no duplicate query', () => {
    const all = [...COMPONENT_QUERIES, ...COMPOSITION_QUERIES].map(q => q.query.toLowerCase());
    expect(new Set(all).size).toBe(all.length);
  });
});
