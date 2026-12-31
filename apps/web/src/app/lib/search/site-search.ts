import { foldSearchText, matchesWord, searchWords } from './search-text';

/** One page of the documentation, in the language on screen. */
export interface SearchPage {
  readonly path: string;
  readonly title: string;
  readonly group: string;
  readonly description: string;
  /** Other words people use for it, in any language. */
  readonly terms: readonly string[];
}

/** The headings of each page, by its path without a language prefix: `[fragment, text]`. */
export type SearchHeadings = Readonly<Record<string, readonly (readonly [string, string])[]>>;

export interface SearchResult {
  readonly page: SearchPage;
  /** Set when the result is a section of the page. */
  readonly heading?: { readonly id: string; readonly text: string };
}

const LIMIT = 20;
const SECTIONS_PER_PAGE = 3;

/** How well a word matches a name: whole word, start of one, anywhere, or a typo away. */
function closeness(text: string, word: string, typos: boolean): number {
  const tokens = text.split(/[^\p{L}\p{N}]+/u);
  if (tokens.includes(word)) return 4;
  if (tokens.some(token => token.startsWith(word))) return 3;
  if (text.includes(word)) return 2;
  return matchesWord(text, word, typos) ? 1 : 0;
}

/** Zero unless every word appears somewhere; then the sum of each word's best place. */
function score(fields: readonly (readonly [string, number])[], words: string[], typos: boolean) {
  let total = 0;
  for (const word of words) {
    const best = Math.max(...fields.map(([text, weight]) => closeness(text, word, typos) * weight));
    if (best === 0) return 0;
    total += best;
  }
  return total / words.length;
}

function find(
  pages: readonly SearchPage[],
  headings: SearchHeadings,
  words: string[],
  typos: boolean
): SearchResult[] {
  const found: { result: SearchResult; score: number }[] = [];
  for (const page of pages) {
    const title = foldSearchText(page.title);
    const slug = page.path.split('/').at(-1)!.replaceAll('-', ' ');
    const pageScore = score(
      [
        [title, 10],
        [slug, 9],
        [foldSearchText(page.terms.join(' ')), 7],
        [foldSearchText(page.group), 2],
        [foldSearchText(page.description), 1],
      ],
      words,
      typos
    );
    if (pageScore > 0) found.push({ result: { page }, score: pageScore });

    const sections = (headings[page.path] ?? [])
      .map(([id, text]) => {
        const folded = foldSearchText(text);
        const matches = words.some(word => matchesWord(folded, word, typos));
        return {
          result: { page, heading: { id, text } },
          score: matches
            ? score(
                [
                  [folded, 5],
                  [title, 5],
                ],
                words,
                typos
              )
            : 0,
        };
      })
      .filter(section => section.score > 0)
      .sort((a, b) => b.score - a.score);
    found.push(...sections.slice(0, SECTIONS_PER_PAGE));
  }
  return found
    .sort((a, b) => b.score - a.score)
    .slice(0, LIMIT)
    .map(({ result }) => result);
}

/**
 * Pages and sections that contain every word of the query, best first. When nothing does, one wrong
 * letter per word is forgiven.
 */
export function searchSite(
  pages: readonly SearchPage[],
  headings: SearchHeadings,
  query: string
): SearchResult[] {
  const words = searchWords(query);
  if (words.length === 0) return [];
  const exact = find(pages, headings, words, false);
  return exact.length > 0 ? exact : find(pages, headings, words, true);
}
