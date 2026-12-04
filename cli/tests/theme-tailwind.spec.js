// The copied theme compiles to the same CSS as the package theme, through Tailwind itself.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const require_ = createRequire(import.meta.url);
const { compile } = require_('tailwindcss');
const theme = require_('../lib/theme.js');

const SOURCE = resolve(__dirname, '../../packages/volt/src/themes');
const TAILWIND = dirname(require_.resolve('tailwindcss/package.json'));
const CANDIDATES = [
  'bg-primary',
  'text-muted-foreground',
  'bg-card',
  'border-input',
  'rounded-md',
  'rounded-pill',
  'shadow-lg',
  'h-control-md',
  'px-inset-sm',
  'gap-stack',
  'font-semibold',
  'dark:bg-surface',
];
/** What Theme Studio exports: a custom palette and style as plain attribute selectors. */
const CUSTOM = `:root[data-color='brand'], [data-volt-theme][data-color='brand'] { --primary: oklch(0.5 0.2 10); }`;

let local;

beforeAll(() => {
  local = mkdtempSync(join(tmpdir(), 'volt-theme-css-'));
  for (const [path, file] of theme.referenceFiles(theme.listThemes())) {
    mkdirSync(dirname(join(local, path)), { recursive: true });
    writeFileSync(join(local, path), file.content);
  }
});
afterAll(() => rmSync(local, { recursive: true, force: true }));

async function build(root, entry) {
  const loadStylesheet = async (id, base) => {
    const path = id === 'tailwindcss' ? join(TAILWIND, 'index.css') : resolve(base, id);
    return { path, base: dirname(path), content: readFileSync(path, 'utf-8') };
  };
  const compiler = await compile(
    `@import 'tailwindcss';\n@import '${join(root, entry)}';\n${CUSTOM}`,
    { base: root, loadStylesheet }
  );
  return compiler
    .build(CANDIDATES)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\n\s*\n/g, '\n');
}

describe('local theme CSS', () => {
  it.each([...theme.listThemes().map(entry => [entry.id, entry.entry])])(
    '%s compiles to the package CSS',
    async (_, entry) => {
      const css = await build(local, entry);
      expect(css).toBe(await build(SOURCE, entry));
      expect(css).toContain('.bg-primary');
      expect(css).toContain('.h-control-md');
      expect(css).toContain("data-color='brand'");
    }
  );
});
