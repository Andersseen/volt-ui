import { describe, expect, it } from 'vitest';
import { cardWidth } from './catalog-rows';

/** How many cards end up in each row of a grid with `tracks` tracks. */
const rows = (total: number, tracks: number, span: (index: number) => number): number[] => {
  const result: number[] = [];
  let used = tracks;
  for (let index = 0; index < total; index++) {
    if (used + span(index) > tracks) {
      result.push(0);
      used = 0;
    }
    used += span(index);
    result[result.length - 1]++;
  }
  // A row that is not full leaves a hole.
  expect(total === 1 || used === tracks, `${total} cards on ${tracks} tracks`).toBe(true);
  return result;
};

describe('rows of the catalog', () => {
  it.each(Array.from({ length: 59 }, (_, i) => i + 2))('%i cards leave no card alone', total => {
    const wide = rows(total, 6, index => (cardWidth(index, total).half ? 3 : 2));
    expect(Math.min(...wide)).toBeGreaterThan(1);

    // On two columns the odd card fills its row instead.
    rows(total, 2, index => (cardWidth(index, total).full ? 2 : 1));
  });

  it('keeps a single result at the size of the others', () => {
    expect(cardWidth(0, 1)).toEqual({ column: 'xl:col-span-2', half: false, full: false });
  });
});
