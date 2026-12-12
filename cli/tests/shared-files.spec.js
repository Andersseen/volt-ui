// A lib-root helper a component imports but the CLI does not list is never copied, and the copy
// does not compile (it happened to `modal-tab-wrap.ts`).
import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const { SHARED_LIB_FILES } = require('../lib/shared-files.js');

const LIB = resolve(__dirname, '../../packages/volt/src/lib');

describe('shared library files', () => {
  it('lists every helper that lives at the root of the library', () => {
    const helpers = readdirSync(join(LIB))
      .filter(file => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
      .sort();
    expect([...SHARED_LIB_FILES].sort()).toEqual(helpers);
  });
});
