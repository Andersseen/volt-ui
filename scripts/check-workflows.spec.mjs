import { describe, expect, it } from 'vitest';
import { conjuncts, workflowProblems } from './lib/workflow-policy.mjs';

const SHA = 'd23441a48e516b6c34aea4fa41551a30e30af803';
const checkout = `      - uses: actions/checkout@${SHA} # v6.1.0
        with:
          persist-credentials: false`;
const workflow = ({ on = '[push]', permissions = '{ contents: read }', job = '', steps }) => `
on: ${on}
permissions: ${permissions}
jobs:
  build:
    runs-on: ubuntu-latest
${job}
    steps:
${steps ?? checkout}
`;
const problems = (source, path = '.github/workflows/x.yml') =>
  workflowProblems([{ path, source }]).join('\n');

describe('workflow policy', () => {
  it('requires the pinned browser runner for a job that installs a Playwright browser (VOLT-AUD-004)', () => {
    const steps = `${checkout}\n      - uses: ./.github/actions/setup-playwright`;
    expect(problems(workflow({ steps }))).toContain('runs-on must be ubuntu-24.04');
    const matrix = workflow({ steps }).replace(
      'runs-on: ubuntu-latest',
      "runs-on: ${{ matrix.browser == 'webkit' && 'ubuntu-24.04' || 'ubuntu-latest' }}"
    );
    expect(problems(matrix)).toContain('runs-on must be ubuntu-24.04');
    const pinned = workflow({ steps }).replace('runs-on: ubuntu-latest', 'runs-on: ubuntu-24.04');
    expect(problems(pinned)).toBe('');
    // A job without browsers may stay on ubuntu-latest.
    expect(problems(workflow({}))).toBe('');
  });

  it('accepts a pinned, read-only workflow and local actions', () => {
    expect(
      problems(workflow({ steps: `${checkout}\n      - uses: ./.github/actions/setup` }))
    ).toBe('');
  });

  it.each(['actions/cache@v6', 'actions/cache@main', 'actions/cache@55cc834', 'docker://node:22'])(
    'rejects the mutable reference %s, naming the file and line',
    reference => {
      const out = problems(workflow({ steps: `      - uses: ${reference}` }));
      expect(out).toMatch(/x\.yml:\d+: .*not pinned/);
      expect(out).toContain(reference);
    }
  );

  it('rejects a mutable reference written in flow style', () => {
    expect(problems(workflow({ steps: '      - { uses: actions/cache@v6 }' }))).toContain(
      'not pinned'
    );
  });

  it('rejects a mutable reference inside a composite action', () => {
    const source = 'runs:\n  using: composite\n  steps:\n    - uses: pnpm/action-setup@v6\n';
    expect(problems(source, '.github/actions/a/action.yml')).toContain('not pinned');
  });

  it('wants the release written beside the SHA', () => {
    expect(problems(workflow({ steps: `      - uses: actions/cache@${SHA}` }))).toContain(
      '# vX.Y.Z'
    );
  });

  it('rejects pull_request_target, write-all, stray write scopes and tokens', () => {
    expect(problems(workflow({ on: '[pull_request_target]' }))).toContain('pull_request_target');
    expect(problems(workflow({ permissions: 'write-all' }))).toContain('write-all');
    for (const scope of ['contents', 'id-token']) {
      expect(problems(workflow({ job: `    permissions: { ${scope}: write }` }))).toContain(
        `${scope}: write`
      );
    }
    expect(problems(workflow({ job: '    env: { NODE_AUTH_TOKEN: x }' }))).toContain('OIDC only');
  });

  it('rejects publishing or deploying from an ordinary job, and secrets outside deploys', () => {
    const run = command => `${checkout}\n      - run: ${command}`;
    expect(problems(workflow({ steps: run('npm publish') }))).toContain('only release.yml');
    expect(problems(workflow({ steps: run('wrangler pages deploy') }))).toContain(
      'not an allowed deploy job'
    );
    expect(
      problems(workflow({ job: '    env: { T: "${{ secrets.CLOUDFLARE_API_TOKEN }}" }' }))
    ).toContain('only the deploy jobs');
  });

  it('wants the deploy gates as required conditions, not as text anywhere in the expression', () => {
    const deploy = condition =>
      problems(
        `on: [push]
permissions: { contents: read }
jobs:
  deploy:
    environment: production
    if: ${JSON.stringify(condition)}
    steps:
      - run: wrangler pages deploy
`,
        '.github/workflows/ci.yml'
      );
    const gate = "github.event_name != 'pull_request' && github.ref == 'refs/heads/main'";
    expect(deploy(`always() && ${gate} && (a == 'x' || b == 'y')`)).toBe('');
    expect(deploy(`${gate} || always()`)).toContain('must require');
    expect(deploy("github.ref == 'refs/heads/main'")).toContain("!= 'pull_request'");
  });

  it('splits only the top level of an expression', () => {
    expect(conjuncts("a && (b || c) && d == '&&'")).toEqual(['a', '(b || c)', "d == '&&'"]);
    expect(conjuncts('a || b')).toBeNull();
  });
});
