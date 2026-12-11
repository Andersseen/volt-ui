/**
 * Deterministic, explainable ranking for `find_components` and `find_compositions`. No index, no
 * model, no network: the same query and metadata always give the same order.
 *
 * A candidate scores from, strongest first:
 *   1. its exact name;
 *   2. cues: the interactions it fulfils (intent-vocabulary.ts). A cue matches when all of its
 *      words are in the query, so a two-word cue outweighs a one-word one;
 *   3. words of the query found in its name, summary and "use when" text, rarer words weighing more
 *      and words that only describe the surroundings ("form", "page", "app") weighing little;
 *   4. minus a penalty when its "not for" text describes the query.
 *
 * Only (1) and (2) make a result confident. A result that merely shares words is `low`, which is how
 * a request Volt has no answer for is told apart from one it has.
 */

/** Words that carry no intent. */
const STOP = new Set(
  (
    'a an the and or of to in on at by for from with without into over under that this these those ' +
    'it its is are be been being i we my our your their me you he she they them someone ' +
    'need want wants should would could can how what when which who where why do does did ' +
    'use using used make makes making build show shows display displays add some any one ' +
    'as if than then so not no but only just also very more most ' +
    'user users people whole new own'
  ).split(' ')
);

/** Words that say where the UI lives rather than what it does. */
const CONTEXT = [
  'form',
  'page',
  'screen',
  'app',
  'application',
  'site',
  'website',
  'ui',
  'component',
  'section',
  'data',
];

/** Different words for one meaning. Keys and values are written as people type them. */
const SYNONYMS: Readonly<Record<string, string>> = {
  pick: 'choose',
  picking: 'choose',
  selection: 'choose',
  choice: 'choose',
  select: 'select',
  find: 'search',
  lookup: 'search',
  query: 'search',
  remove: 'delete',
  destroy: 'delete',
  permanent: 'irreversible',
  permanently: 'irreversible',
  verify: 'confirm',
  sure: 'confirm',
  confirmation: 'confirm',
  transient: 'temporary',
  brief: 'temporary',
  briefly: 'temporary',
  remote: 'server',
  api: 'server',
  asynchronous: 'server',
  async: 'server',
  notify: 'notification',
  several: 'multiple',
  many: 'multiple',
  items: 'item',
  options: 'option',
  attach: 'upload',
  settings: 'setting',
  preferences: 'setting',
  passcode: 'code',
  colour: 'color',
  paginate: 'pagination',
  look: 'search',
  paging: 'pagination',
  signup: 'register',
  // A pane is a panel; without this "panes" stems to "pan" and never meets a panel cue.
  pane: 'panel',
  panes: 'panel',
  // Everyday words for the same things.
  yes: 'agree',
  tick: 'checkbox',
  ticked: 'checkbox',
  wipe: 'delete',
  erase: 'delete',
  drop: 'delete',
  disappear: 'temporary',
  vanish: 'temporary',
  disappearing: 'temporary',
  grey: 'placeholder',
  gray: 'placeholder',
  fetching: 'loading',
  fetch: 'loading',
  flip: 'turn',
  enable: 'enable',
  disable: 'enable',
  gear: 'icon',
  cog: 'icon',
  point: 'hover',
  mouseover: 'hover',
  birthday: 'date',
  birthdate: 'date',
  deadline: 'date',
  appointment: 'booking',
  texted: 'sms',
  left: 'left',
  rail: 'sidebar',
  picture: 'photo',
  image: 'photo',
  full: 'capacity',
  storage: 'disk',
  unread: 'count',
};

/** One stem for "type", "types", "typed" and "typing"; the same function reads queries and data. */
function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && w.endsWith('es') && /(ch|sh|x|ss)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  if (w.length > 3 && /([b-df-hj-np-tv-z])\1$/.test(w) && !/(ss|ll)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1);
  return w;
}

/**
 * Negations are stop words for word overlap, but they are what a cue like "no results" means:
 * dropped, that cue became "results" and claimed every query about results (Plan 21).
 */
const NEGATIONS = new Set(['no', 'not', 'without']);

export function tokenize(text: string, options: { negations?: boolean } = {}): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter(
      word =>
        word.length > 1 && (!STOP.has(word) || (options.negations === true && NEGATIONS.has(word)))
    )
    .map(word => stem(SYNONYMS[word] ?? word));
}

const CONTEXT_STEMS = new Set(CONTEXT.flatMap(text => tokenize(text)));

export interface RankDocument {
  readonly id: string;
  /** Every name the candidate answers to: key, title. */
  readonly names: readonly string[];
  readonly summary: string;
  readonly useWhen: string;
  /** Sentences saying what it is NOT for; the part before ":" is the situation. */
  readonly notFor?: readonly string[];
  /** Interactions it fulfils, from the intent vocabulary. */
  readonly cues?: readonly string[];
}

export type Confidence = 'high' | 'medium' | 'low';

export interface Ranking {
  readonly id: string;
  readonly score: number;
  readonly confidence: Confidence;
  /** Why it matched, in words a caller can show. */
  readonly matched: readonly string[];
  /** A "not for" sentence the query resembles, when there is one. */
  readonly caution?: string;
}

interface Prepared {
  readonly doc: RankDocument;
  readonly names: readonly string[][];
  readonly nameWords: Set<string>;
  readonly summary: Set<string>;
  readonly useWhen: Set<string>;
  readonly cues: readonly { text: string; words: string[] }[];
  readonly notFor: readonly { text: string; words: string[] }[];
}

export function createRanker(documents: readonly RankDocument[]) {
  const prepared: Prepared[] = documents.map(doc => ({
    doc,
    names: doc.names.map(name => tokenize(name)),
    nameWords: new Set(doc.names.flatMap(name => tokenize(name))),
    summary: new Set(tokenize(doc.summary)),
    useWhen: new Set(tokenize(doc.useWhen)),
    cues: (doc.cues ?? []).map(text => ({ text, words: tokenize(text, { negations: true }) })),
    notFor: (doc.notFor ?? []).map(text => ({ text, words: tokenize(text.split(':')[0]) })),
  }));

  const frequency = new Map<string, number>();
  for (const p of prepared) {
    for (const word of new Set([...p.nameWords, ...p.summary, ...p.useWhen])) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }
  const rarity = (word: string) =>
    Math.log(1 + prepared.length / (1 + (frequency.get(word) ?? 0))) *
    (CONTEXT_STEMS.has(word) ? 0.2 : 1);

  return (query: string): Ranking[] => {
    const words = new Set(tokenize(query));
    if (!words.size) return [];
    const cueWords = new Set(tokenize(query, { negations: true }));
    const exact = tokenize(query).join(' ');

    return prepared
      .map(p => {
        const isExact = p.names.some(name => name.join(' ') === exact);
        const named = p.names.find(name => name.length && name.every(w => words.has(w)));
        const cues = p.cues
          .filter(cue => cue.words.length && cue.words.every(w => cueWords.has(w)))
          .sort((a, b) => b.words.length - a.words.length || a.text.localeCompare(b.text));
        // The most specific cue counts in full; further ones add less, so a candidate with many
        // overlapping cues does not win by repetition.
        const cueScore = cues.reduce(
          (sum, cue, i) =>
            sum +
            cue.words.reduce((n, w) => n + (CONTEXT_STEMS.has(w) ? 1.5 : 5), 0) *
              (i === 0 ? 1 : 0.3),
          0
        );
        let lexical = 0;
        for (const word of words) {
          const weight = p.nameWords.has(word)
            ? 2
            : p.summary.has(word)
              ? 0.8
              : p.useWhen.has(word)
                ? 0.5
                : 0;
          lexical += weight * rarity(word);
        }
        const caution = p.notFor.find(
          n => n.words.filter(w => words.has(w) && !CONTEXT_STEMS.has(w)).length >= 2
        );
        const nameScore = named ? (named.every(w => CONTEXT_STEMS.has(w)) ? 0 : 3) : 0;
        const score =
          (isExact ? 100 : 0) + cueScore + nameScore + lexical - (caution && !isExact ? 3 : 0);
        const confidence: Confidence =
          isExact || cueScore >= 10 ? 'high' : cueScore > 0 || named ? 'medium' : 'low';
        return {
          id: p.doc.id,
          score: Math.round(score * 100) / 100,
          confidence,
          matched: [
            ...(isExact ? ['exact name'] : named ? [`named "${p.doc.names[0]}"`] : []),
            ...cues.slice(0, 2).map(c => c.text),
          ],
          ...(caution ? { caution: caution.text } : {}),
        };
      })
      .filter(r => r.score > 0.5)
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  };
}
