import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');
const families = (file: string) =>
  [...read(file).matchAll(/^export \* from '(\.\/lib\/[^']+)';$/gm)].map(match => match[1]).sort();

describe('package entry files', () => {
  const shared = families('package-shared.ts');

  it.each([
    ['public-api.ts', 'package-primary.ts'],
    ['quartz-api.ts', 'package-quartz.ts'],
  ])('%s is what %s and the shared entry publish', (api, entry) => {
    expect([...families(entry), ...shared].sort()).toEqual(families(api));
    expect(read(entry)).toContain("export * from '@voltui/components/shared';");
    // Nothing else is exported from the API file in a form this comparison cannot see.
    expect(read(api).match(/^export /gm)).toHaveLength(families(api).length);
  });

  it('keeps the theme out: overlays inject its scope by relative import, so it must not be split', () => {
    expect(shared).not.toContain('./lib/components/theme');
  });
});
