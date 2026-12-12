/** The manual checklist says how many rows are open; adding a row must not leave that wrong. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const text = readFileSync('docs/quality/manual-a11y-checklist.md', 'utf8');

/** The rows of every step table: those whose header starts with a `#` column. */
function rowNumbers(markdown) {
  const numbers = [];
  let inStepTable = false;
  for (const line of markdown.split('\n')) {
    if (!line.startsWith('|')) inStepTable = false;
    else if (/^\|\s*#\s*\|/.test(line)) inStepTable = true;
    else if (inStepTable) {
      const number = line.match(/^\|\s*(\d+)\s*\|/)?.[1];
      if (number) numbers.push(Number(number));
    }
  }
  return numbers.sort((a, b) => a - b);
}

describe('manual accessibility checklist', () => {
  const numbers = rowNumbers(text);

  it('numbers its rows 1..n without gaps or repeats', () => {
    expect(numbers.length).toBeGreaterThan(0);
    expect(numbers).toEqual(numbers.map((_, index) => index + 1));
  });

  it('states the number of open rows it holds', () => {
    const stated = Number(text.match(/\*\*All (\d+) rows are open\.\*\*/)?.[1]);
    expect(stated).toBe(numbers.length);
  });
});
