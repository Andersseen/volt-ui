/** Case- and accent-insensitive, so "dialogo" finds "Diálogo" and "MODAL" finds "modal". */
export function foldSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export const searchWords = (query: string): string[] =>
  foldSearchText(query).split(/\s+/).filter(Boolean);

/** Shorter words have too many neighbours one letter away. */
const TYPO_MIN_LENGTH = 4;

/** One letter missing, extra, wrong, or two neighbours swapped. */
export function oneTypoApart(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/**
 * Whether folded text contains a folded word. With `typos`, a word of four letters or more also
 * matches the beginning of any word of the text that is one letter away from it.
 */
export function matchesWord(text: string, word: string, typos = false): boolean {
  if (text.includes(word)) return true;
  if (!typos || word.length < TYPO_MIN_LENGTH) return false;
  return text
    .split(/[^\p{L}\p{N}]+/u)
    .some(token =>
      [word.length - 1, word.length, word.length + 1].some(
        length => length <= token.length && oneTypoApart(token.slice(0, length), word)
      )
    );
}
