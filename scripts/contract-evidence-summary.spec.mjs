import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'volt-evidence-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const spec = (title, expectedStatus, status) => ({
  title,
  file: 'a.spec.ts',
  tests: [{ projectName: 'webkit', expectedStatus, status, annotations: [], results: [] }],
});

describe('contract evidence summary', () => {
  it('never counts an expected failure as a pass, and names it', () => {
    mkdirSync(join(dir, 'consumer'));
    writeFileSync(
      join(dir, 'consumer', 'results.json'),
      JSON.stringify({
        suites: [
          {
            title: 'a.spec.ts',
            specs: [
              spec('works', 'passed', 'expected'),
              spec('Tab keeps focus inside', 'failed', 'expected'),
              spec('not here', 'skipped', 'skipped'),
            ],
          },
        ],
      })
    );
    const out = execFileSync('node', ['scripts/contract-evidence-summary.mjs', dir], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_STEP_SUMMARY: '' },
    });
    // passed, failed, flaky, skipped, expected failures, blocked
    expect(out).toContain('| consumer | webkit | 1 | 0 | 0 | 1 | 1 | 0 |');
    expect(out).toMatch(/## Expected failures \(1\)[\s\S]*Tab keeps focus inside/);
    expect(out).toContain('## Not covered by this evidence');
  });
});
