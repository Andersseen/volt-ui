import { signal, type Signal } from '@angular/core';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { overrideQuartzInput, replaceQuartzIds } from '../quartz-ids';

class FakeDirective {
  readonly delay = signal(0).asReadonly();
  readonly id: string = 'qz-1';
}

describe('Quartz bridge', () => {
  it('replaces a field the directive has', () => {
    const directive = new FakeDirective();
    overrideQuartzInput(directive, 'delay', signal(200));
    replaceQuartzIds(directive, { id: 'volt-1' });
    expect(directive.delay()).toBe(200);
    expect(directive.id).toBe('volt-1');
  });

  it('says so when another Quartz version does not have the field, instead of doing nothing', () => {
    const directive = new FakeDirective() as FakeDirective & {
      openDelay: Signal<number>;
      panelId: string;
    };
    expect(() => overrideQuartzInput(directive, 'openDelay', signal(1))).toThrow(
      /FakeDirective has no "openDelay".*peer range/
    );
    expect(() => replaceQuartzIds(directive, { panelId: 'volt-1' })).toThrow(/no "panelId"/);
  });

  /*
   * Everything that reaches into a Quartz directive is one of these, and each is explained in
   * docs/quartz-upstream-requirements.md. A new one belongs in the helpers, or in this list with
   * a reason and a removal condition there.
   */
  it('is the only way a wrapper writes into a Quartz directive', () => {
    const root = join(import.meta.dirname);
    const direct = globSync('**/*.ts', { cwd: root })
      .filter(file => !file.endsWith('.spec.ts'))
      .flatMap(file =>
        [
          ...readFileSync(join(root, file), 'utf8').matchAll(
            /Object\.(?:defineProperty|assign)\((?:this\.)?(?:quartz|select|directive)\b[^)]*?'(\w+)'/g
          ),
        ].map(match => `${file}: ${match[1]}`)
      );
    expect(direct).toEqual(['navigation-menu/navigation-menu-item.ts: element']);
  });
});
