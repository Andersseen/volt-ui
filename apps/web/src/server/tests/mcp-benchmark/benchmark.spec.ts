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
  PLAN_19_BLIND_COMPONENT_QUERIES,
  PLAN_19_BLIND_COMPOSITION_QUERIES,
  PLAN_21_AUDIT_QUERIES,
  PLAN_21_HELDOUT_QUERIES,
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
    // Plan 19 blind sets: reported, never asserted, never tuned against (see queries.ts).
    report(
      'components plan 19 blind',
      evaluate(PLAN_19_BLIND_COMPONENT_QUERIES, components),
      !!process.env['MCP_BENCH']
    );
    report(
      'compositions plan 19 blind',
      evaluate(PLAN_19_BLIND_COMPOSITION_QUERIES, compositions),
      !!process.env['MCP_BENCH']
    );
    // Plan 21: the audit's hosted queries (development) and the frozen ambiguity set (reported only).
    report('components plan 21 audit', evaluate(PLAN_21_AUDIT_QUERIES, components), true);
    report(
      'components plan 21 held-out',
      evaluate(PLAN_21_HELDOUT_QUERIES, components),
      !!process.env['MCP_BENCH']
    );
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

  // Plan 21 (VOLT-AUD-009): the audit's hosted queries are development queries, so they are asserted.
  it('answers every audit query first, with intent words over a homonym', () => {
    for (const q of PLAN_21_AUDIT_QUERIES) {
      expect(findComponents(q.query)[0]?.key, q.query).toBe(q.expect[0]);
    }
  });

  it('reads a negated cue as a negation, not as its remaining word', () => {
    // "no results" is an Empty State cue; "results" alone must not claim the query.
    expect(findComponents('Choose someone from asynchronous server results')[0]?.key).toBe(
      'combobox'
    );
    expect(findComponents('what to show for a search with no results')[0]?.key).toBe('empty-state');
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

  it('keeps the Plan 19 blind sets distinct from every earlier query', () => {
    const earlier = new Set(
      [
        ...COMPONENT_QUERIES,
        ...COMPOSITION_QUERIES,
        ...ROUND_TWO_QUERIES,
        ...LATE_COMPONENT_QUERIES,
      ].map(q => q.query.toLowerCase())
    );
    const blind = [...PLAN_19_BLIND_COMPONENT_QUERIES, ...PLAN_19_BLIND_COMPOSITION_QUERIES];
    for (const q of blind) expect(earlier.has(q.query.toLowerCase()), q.query).toBe(false);
    expect(new Set(blind.map(q => q.query)).size).toBe(blind.length);
    // Frozen: a change to the size means a query was added or removed after scoring.
    expect(PLAN_19_BLIND_COMPONENT_QUERIES).toHaveLength(24);
    expect(PLAN_19_BLIND_COMPOSITION_QUERIES).toHaveLength(9);
  });
});
