#!/usr/bin/env node
/** Static checks of every workflow and composite action: `pnpm check:workflows`. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { workflowProblems } from './lib/workflow-policy.mjs';

const paths = ['.github/workflows', '.github/actions'].filter(existsSync).flatMap(root =>
  readdirSync(root, { recursive: true })
    .filter(file => /\.ya?ml$/.test(file))
    .map(file => join(root, file))
);
const problems = workflowProblems(
  paths.map(path => ({ path, source: readFileSync(path, 'utf8') }))
);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${paths.length} workflow and action files satisfy the policy`);
