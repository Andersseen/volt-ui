/**
 * How wide each card is, so that no row of the listing ends with one card alone.
 *
 * Two columns from `sm`: an odd card at the end takes the whole row, with a lower preview so it does not
 * fill the screen. Three from `xl`, on a grid of six tracks: when the last row would be short, the last
 * two cards (or four, when one would be left over) take half the width each. A single result keeps its size.
 */
export const CATALOG_GRID = 'grid gap-5 sm:grid-cols-2 xl:grid-cols-6';

export interface CardWidth {
  /** Classes for the card, as an item of `CATALOG_GRID`. */
  readonly column: string;
  /** Half a row at `xl`. */
  readonly half: boolean;
  /** A whole row between `sm` and `xl`. */
  readonly full: boolean;
}

export function cardWidth(index: number, total: number): CardWidth {
  const left = total % 3;
  const halves = total < 2 || left === 0 ? 0 : left === 1 ? 4 : 2;
  const half = index >= total - halves;
  const full = total > 1 && total % 2 === 1 && index === total - 1;
  return {
    column: `${full ? 'sm:col-span-2' : ''} ${half ? 'xl:col-span-3' : 'xl:col-span-2'}`.trim(),
    half,
    full,
  };
}
