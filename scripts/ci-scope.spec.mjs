import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { plan, scope, SCOPES } from './ci-scope.mjs';
import { gate, JOBS } from './ci-gate.mjs';

const selected = files =>
  Object.entries(scope(files))
    .filter(([, on]) => on)
    .map(([name]) => name);

describe('CI scope of a pull request', () => {
  it.each([
    ['specs and engineering notes', ['specs/v2/SDD.md', 'docs/headless-backends.md'], []],
    ['a root guide', ['README.md'], []],
    ['agent skill text', ['cli/agent/skills/volt-ui/SKILL.md'], ['packages', 'published']],
    ['the CLI', ['cli/lib/theme.js'], ['packages', 'published', 'quartz', 'consumer']],
    ['the MCP server', ['apps/web/src/server/routes/mcp.ts'], ['packages', 'published', 'web']],
    ['a docs page', ['apps/web/src/app/pages/index.page.ts'], ['web']],
    ['the Recipes app', ['apps/recipes/src/app/pages/index.page.ts'], ['recipes']],
    ['a composition', ['apps/recipes/src/app/blocks/hero/hero.ts'], ['packages', 'recipes']],
    ['a story', ['stories/components/button.stories.ts'], ['storybook']],
    [
      'a Quartz adapter',
      ['packages/volt/src/lib/quartz/dialog/dialog-root.ts'],
      ['packages', 'published', 'contracts', 'quartz', 'consumer', 'web', 'parity'],
    ],
    [
      'a component demo page',
      ['apps/web/src/app/pages/(components-docs)/docs/components/select.page.ts'],
      ['web', 'parity'],
    ],
    ['the parity inventory', ['e2e/visual-parity/inventory.json'], ['web', 'parity']],
    // Its Firefox and WebKit runs live in the parity job's browser matrix.
    ['the Quartz demo-loading recovery', ['e2e/backend-loading.spec.ts'], ['web', 'parity']],
    ['a unit spec only', ['packages/volt/src/lib/components/button/button.spec.ts'], []],
  ])('%s', (_, files, expected) => {
    expect(selected(files)).toEqual(expected);
  });

  it.each([
    'packages/volt/src/lib/components/button/button.ts',
    'packages/volt/src/themes/core.css',
    'packages/shared/components/code-panel.ts',
    'scripts/check-consumer.mjs',
    'pnpm-lock.yaml',
    'package.json',
    '.github/workflows/ci.yml',
    'COMPONENT_STATUS.md',
    'some/new/place.ts',
  ])('shared or unknown path %s selects everything', file => {
    expect(selected(['README.md', file])).toEqual(SCOPES);
  });

  it('takes the union of every changed path', () => {
    expect(selected(['apps/web/src/main.ts', 'stories/a.stories.ts'])).toEqual([
      'web',
      'storybook',
    ]);
  });

  it('fails safe: pushes, unknown events, missing merge base and empty diffs run everything', () => {
    const everything = Object.fromEntries(SCOPES.map(name => [name, true]));
    for (const event of ['push', 'schedule', 'workflow_dispatch', 'merge_group', undefined]) {
      expect(plan({ event, base: 'abc' }).result).toEqual(everything);
    }
    const broken = () => {
      throw new Error('no merge base');
    };
    expect(plan({ event: 'pull_request', base: 'abc' }, broken).result).toEqual(everything);
    expect(plan({ event: 'pull_request', base: 'abc' }, () => '').result).toEqual(everything);
    expect(plan({ event: 'pull_request' }).result).toEqual(everything);
  });
});

describe('CI verification gate', () => {
  const needs = (on, results = {}) =>
    Object.fromEntries(
      Object.entries(JOBS).map(([name, selector]) => [
        name,
        {
          result: results[name] ?? (!selector || on.includes(selector) ? 'success' : 'skipped'),
          outputs:
            name === 'changes'
              ? Object.fromEntries(SCOPES.map(s => [s, String(on.includes(s))]))
              : {},
        },
      ])
    );

  it('passes when every selected job passed and the rest were skipped', () => {
    expect(gate(needs([]))).toEqual([]);
    expect(gate(needs(['web']))).toEqual([]);
    expect(gate(needs(SCOPES))).toEqual([]);
  });

  it.each(['failure', 'cancelled', 'skipped'])('fails a required job that ended %s', result => {
    expect(gate(needs(SCOPES, { quartz: result })).join()).toContain('quartz');
    expect(gate(needs([], { unit: result })).join()).toContain('unit');
  });

  it('fails a failed job even when it was not selected', () => {
    expect(gate(needs([], { storybook: 'failure' }))).not.toEqual([]);
  });

  it('fails closed on missing evidence', () => {
    const missing = needs(['web']);
    delete missing.ssr;
    expect(gate(missing)).not.toEqual([]);
    const undecided = needs([]);
    undecided.changes.outputs = {};
    expect(gate(undecided)).not.toEqual([]);
    expect(gate(needs([], { changes: 'failure' }))).not.toEqual([]);
    expect(gate({})).not.toEqual([]);
  });

  it('knows exactly the jobs the workflow gates, and every scope output is published', () => {
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    const verify = ci.slice(ci.indexOf('\n  verify:'), ci.indexOf('\n  deploy-recipes:'));
    const listed = verify
      .match(/needs:\s*\[([\s\S]*?)\]/)[1]
      .split(',')
      .map(name => name.trim())
      .filter(Boolean);
    expect([...listed].sort()).toEqual(Object.keys(JOBS).sort());
    for (const name of SCOPES) {
      expect(ci).toContain(`${name}: \${{ steps.scope.outputs.${name} }}`);
    }
  });
});
