/**
 * The invariants of this repository's workflows and composite actions, read as data. Pure: the
 * caller provides the files. See scripts/check-workflows.mjs and RELEASING.md "Workflow policy".
 */
import { parse } from 'yaml';

const PINNED = /^[\w.-]+\/[\w.-]+(\/[\w./-]+)?@[0-9a-f]{40}$/;
const RELEASE = '.github/workflows/release.yml';
/** The only jobs that may hold a write permission or a secret. */
const WRITERS = {
  [`${RELEASE}#release`]: ['contents', 'id-token'],
  [`${RELEASE}#refresh-site`]: ['actions'],
};
/**
 * The runner image every browser job uses. `ubuntu-latest` moves between images mid-rollout (on
 * 2026-12-10 one SSR shard landed on an ubuntu-26.04 image whose apt sources lacked the Ubuntu
 * archive, so `playwright install-deps` failed with exit 100 before any assertion ran;
 * VOLT-AUD-004). Ubuntu 24.04 is an operating system Playwright supports; one image for every
 * browser job keeps the installed OS packages and the cached browser consistent across shards.
 */
export const BROWSER_RUNNER = 'ubuntu-24.04';
const DEPLOYERS = [
  '.github/workflows/ci.yml#deploy',
  '.github/workflows/ci.yml#deploy-recipes',
  '.github/workflows/ci.yml#deploy-storybook',
];

/** The operands of the top-level `&&` chain of an Actions expression; null if it has a top-level `||`. */
export function conjuncts(expression = '') {
  const text = String(expression)
    .replace(/^\s*\$\{\{|\}\}\s*$/g, '')
    .trim();
  const parts = [];
  let depth = 0;
  let quoted = false;
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === "'") quoted = !quoted;
    if (!quoted) {
      if (char === '(') depth++;
      if (char === ')') depth--;
      if (depth === 0 && text.startsWith('||', i)) return null;
      if (depth === 0 && text.startsWith('&&', i)) {
        parts.push(current);
        current = '';
        i++;
        continue;
      }
    }
    current += char;
  }
  parts.push(current);
  return parts.map(part => part.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

const requires = (job, condition) => conjuncts(job.if)?.includes(condition) ?? false;

/** Every `uses:` line must name a local action or a full commit SHA, with the release beside it. */
function pinProblems(path, source) {
  return source.split('\n').flatMap((line, index) => {
    const match = /^\s*(?:-\s+)?uses:\s*['"]?([^\s'"#]+)['"]?\s*(#.*)?$/.exec(line);
    if (!match) return [];
    const [, reference, comment] = match;
    const at = `${path}:${index + 1}`;
    if (reference.startsWith('./')) return [];
    if (!PINNED.test(reference)) {
      return [`${at}: ${reference} is not pinned to a full commit SHA`];
    }
    return /^#\s*v\d+\.\d+\.\d+/.test(comment ?? '')
      ? []
      : [`${at}: ${reference} needs the release it is, as a "# vX.Y.Z" comment`];
  });
}

/** `uses` values as YAML reads them, so a flow-style or multi-line step cannot hide one. */
function parsedUses(node, found = []) {
  if (Array.isArray(node)) node.forEach(child => parsedUses(child, found));
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === 'uses' && typeof value === 'string') found.push(value);
      else parsedUses(value, found);
    }
  }
  return found;
}

function checkoutProblems(where, steps = []) {
  return steps
    .filter(step => step.uses?.startsWith('actions/checkout@'))
    .filter(step => step.with?.['persist-credentials'] !== false)
    .map(() => `${where}: checkout must set persist-credentials: false`);
}

function jobProblems(path, name, job, workflow) {
  const where = `${path}#${name}`;
  const problems = checkoutProblems(where, job.steps);
  const permissions = job.permissions ?? workflow.permissions;
  if (typeof permissions === 'string') problems.push(`${where}: permissions: ${permissions}`);
  else {
    for (const [scope, level] of Object.entries(permissions ?? {})) {
      if (level === 'write' && !WRITERS[where]?.includes(scope)) {
        problems.push(`${where}: may not hold ${scope}: write`);
      }
    }
  }
  const text = JSON.stringify(job);
  if (/setup-playwright|playwright install/.test(text) && job['runs-on'] !== BROWSER_RUNNER) {
    problems.push(`${where}: installs a Playwright browser, so runs-on must be ${BROWSER_RUNNER}`);
  }
  if (/\bsecrets\./.test(text) && !DEPLOYERS.includes(where)) {
    problems.push(`${where}: only the deploy jobs may read secrets`);
  }
  if (job.secrets) problems.push(`${where}: may not pass secrets to a called workflow`);
  if (DEPLOYERS.includes(where) || /wrangler pages deploy|deploy:cf/.test(text)) {
    if (!DEPLOYERS.includes(where)) problems.push(`${where}: is not an allowed deploy job`);
    for (const condition of [
      "github.event_name != 'pull_request'",
      "github.ref == 'refs/heads/main'",
    ]) {
      if (!requires(job, condition)) problems.push(`${where}: if: must require ${condition}`);
    }
    if (!job.environment) problems.push(`${where}: must name a deployment environment`);
  }
  if (/scripts\/release\.mjs|(npm|pnpm) publish|publish:(lib|cli|agent)/.test(text)) {
    if (where !== `${RELEASE}#release`) problems.push(`${where}: only release.yml may publish`);
    if (![job.needs].flat().includes('authorize')) problems.push(`${where}: must need authorize`);
    if (!requires(job, "needs.authorize.outputs.authorized == 'true'")) {
      problems.push(`${where}: if: must require the authorize verdict`);
    }
    if (/actions\/(cache|download-artifact)@|"cache":/.test(text)) {
      problems.push(`${where}: a publishing job restores no cache and no artifact`);
    }
  }
  return problems;
}

/** @param {{ path: string, source: string }[]} files @returns {string[]} */
export function workflowProblems(files) {
  return files.flatMap(({ path, source }) => {
    const problems = pinProblems(path, source);
    let doc;
    try {
      doc = parse(source);
    } catch (error) {
      return [...problems, `${path}: not valid YAML: ${error.message}`];
    }
    for (const reference of parsedUses(doc)) {
      if (!reference.startsWith('./') && !PINNED.test(reference)) {
        if (!problems.some(p => p.includes(reference))) {
          problems.push(`${path}: ${reference} is not pinned to a full commit SHA`);
        }
      }
    }
    if (/NPM_TOKEN|NODE_AUTH_TOKEN|_authToken/.test(JSON.stringify(doc))) {
      problems.push(`${path}: npm authentication is OIDC only; no token`);
    }
    if (doc.runs) return [...problems, ...checkoutProblems(path, doc.runs.steps)];

    const events =
      typeof doc.on === 'string'
        ? [doc.on]
        : Array.isArray(doc.on)
          ? doc.on
          : Object.keys(doc.on ?? {});
    if (events.includes('pull_request_target')) {
      problems.push(
        `${path}: pull_request_target runs untrusted code with the repository's rights`
      );
    }
    if (path === RELEASE && events.some(e => !['workflow_run', 'workflow_dispatch'].includes(e))) {
      problems.push(`${path}: may only be triggered by workflow_run or workflow_dispatch`);
    }
    if (doc.permissions === undefined) problems.push(`${path}: declare top-level permissions`);
    else if (typeof doc.permissions === 'string') {
      problems.push(`${path}: permissions: ${doc.permissions}`);
    } else if (Object.values(doc.permissions).includes('write')) {
      problems.push(`${path}: write permissions belong to a job, not the whole workflow`);
    }
    for (const [name, job] of Object.entries(doc.jobs ?? {})) {
      problems.push(...jobProblems(path, name, job, doc));
    }
    return problems;
  });
}
