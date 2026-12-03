#!/usr/bin/env node
// Packs the three publishable packages for real and proves each tarball carries the repository's
// MIT LICENSE (and declares MIT). Needs a built library and a generated manifest:
//   pnpm build:lib && pnpm manifest && pnpm check:licenses
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const license = readFileSync(join(ROOT, 'LICENSE'), 'utf8').trim();
const work = mkdtempSync(join(tmpdir(), 'volt-licenses-'));
const problems = [];

try {
  for (const folder of ['dist/volt', 'cli', 'cli/agent']) {
    const [packed] = JSON.parse(
      execFileSync(
        'npm',
        ['pack', '--json', '--pack-destination', work, '--cache', join(ROOT, '.npm-cache')],
        { cwd: join(ROOT, folder), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
      )
    );
    const tarball = join(work, packed.filename.replace('@', '').replace('/', '-'));
    const read = file =>
      execFileSync('tar', ['-xOzf', tarball, `package/${file}`], { encoding: 'utf8' });
    const files = packed.files.map(f => f.path);
    if (!files.includes('LICENSE')) problems.push(`${packed.name}: no LICENSE in the tarball`);
    else if (read('LICENSE').trim() !== license)
      problems.push(`${packed.name}: LICENSE differs from the repository's`);
    if (JSON.parse(read('package.json')).license !== 'MIT')
      problems.push(`${packed.name}: package.json does not declare MIT`);
    console.log(
      `${packed.name}@${packed.version}: ${files.length} files, ${files.includes('LICENSE') ? 'LICENSE included' : 'LICENSE MISSING'}`
    );
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
