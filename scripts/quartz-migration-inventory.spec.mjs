import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const exceptions = read('packages/volt/src/lib/quartz/contract-exceptions.json');
const { inputs } = read('packages/volt/src/lib/quartz/migration-inventory.json');

const CLASSIFICATIONS = [
  'shared public API candidate',
  'intentional backend extension',
  'safe compatibility adapter',
  'Quartz upstream capability',
  'v2 deprecation candidate',
  'manual migration requirement',
];

describe('Quartz migration inventory', () => {
  it('has exactly one row per input the Quartz entry omits', () => {
    const omitted = Object.entries(exceptions)
      .filter(([family]) => !family.startsWith('$'))
      .flatMap(([family, entry]) =>
        Object.entries(entry.omittedInputs ?? {}).flatMap(([selector, names]) =>
          names.map(name => `${family} ${selector} ${name}`)
        )
      );
    expect(inputs.map(row => `${row.family} ${row.selector} ${row.input}`).sort()).toEqual(
      omitted.sort()
    );
  });

  it('classifies every row, says what to do and names a test that exists', () => {
    for (const row of inputs) {
      expect(CLASSIFICATIONS).toContain(row.classification);
      for (const value of Object.values(row)) expect(value).toBeTruthy();
      expect(existsSync(row.regressionTest)).toBe(true);
    }
  });
});
