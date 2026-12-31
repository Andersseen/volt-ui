// The Quickstart states what each headless backend covers. The numbers come from the generated
// classification (`pnpm generate:backend-support`); prose cannot import it, so this compares them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BACKEND_ANGULAR, BACKEND_COVERAGE } from '@shared/lib/backend-support.generated';

describe('quickstart backend figures', () => {
  it.each(['docs', 'docs-es', 'docs-uk'])('%s matches the classification', folder => {
    const page = readFileSync(
      join(process.cwd(), 'apps/web/src/authoring', folder, 'quickstart.md'),
      'utf8'
    );
    const line = (start: string) => page.split('\n').find(text => text.startsWith(start)) ?? '';
    const { components, quartzImplementations, shared } = BACKEND_COVERAGE;
    const ngp = line('- **ng-primitives**');
    expect(ngp).toContain(String(components));
    expect(ngp).toContain(BACKEND_ANGULAR['ng-primitives'].strict.join(', '));
    const quartz = line('- **Quartz Headless**');
    expect(quartz.match(/\d+(?:\.\d+\+)?/g)).toEqual([
      String(quartzImplementations + shared),
      String(components),
      String(quartzImplementations),
      String(shared),
      ...BACKEND_ANGULAR.quartz.strict,
    ]);
  });
});
