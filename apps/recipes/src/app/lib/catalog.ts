import type { PlainTranslationKey } from '@shared/i18n/i18n';
import {
  BLOCK_CATEGORIES,
  BLOCKS,
  blockBySlug,
  categoryFor,
  type BlockMetadata,
  type BlockSlug,
} from './blocks-metadata';
import { LAYOUT_CATEGORIES, LAYOUTS, type LayoutMetadata } from './layouts-metadata';
import { DEFAULT_FRAME, type PreviewFrame } from './preview-frame';
import { RECIPES, type RecipeMetadata } from './recipes-metadata';

/**
 * The one description of everything Recipes publishes.
 *
 * Routes, listing cards, the header navigation, the sitemap and the page head are all read from
 * `CATALOG`, so an entry cannot be reachable in one and absent from another. The per-kind
 * metadata modules (`blocks-metadata`, `layouts-metadata`, `recipes-metadata`) stay the place
 * the facts are authored; this module only gives them one shape.
 *
 * Adding an entry (docs/recipes-app.md "Adding a recipe"): author its metadata and add its
 * `*.page.ts`, which shows its source. `pnpm generate:compositions` fails if either is missing.
 */
export type CatalogKind = 'blocks' | 'layouts' | 'patterns';

export const CATALOG_KINDS: readonly CatalogKind[] = ['blocks', 'layouts', 'patterns'];

export interface CatalogAtom {
  /** Exported class name, e.g. `VoltCard`. */
  readonly name: string;
  /** Path on the Volt UI docs site. */
  readonly path: string;
}

export interface CatalogEntry {
  /** Stable across renames of the route: `blocks/hero`. */
  readonly id: string;
  readonly kind: CatalogKind;
  readonly slug: string;
  /** Public route on the Recipes origin, without a locale prefix. */
  readonly path: string;
  /** The name in the reader's language. */
  readonly nameKey: PlainTranslationKey;
  /** One line for a listing card. */
  readonly summaryKey: PlainTranslationKey;
  /** The group the entry is filed under on its listing page. */
  readonly groupKey?: PlainTranslationKey;
  /** That group's id, for filtering: one of `groupsOf(kind)`. */
  readonly groupId?: string;
  /** Volt components the entry is built from — "related components". */
  readonly atoms: readonly CatalogAtom[];
  /** How a card frames its live preview. */
  readonly frame: PreviewFrame;
}

const fromBlock = (block: BlockMetadata): CatalogEntry => ({
  id: `blocks/${block.slug}`,
  kind: 'blocks',
  slug: block.slug,
  path: block.path,
  nameKey: block.labelKey,
  summaryKey: block.taglineKey,
  groupKey: categoryFor(block).labelKey,
  groupId: block.category,
  atoms: block.atoms,
  frame: block.frame ?? DEFAULT_FRAME,
});

const fromLayout = (layout: LayoutMetadata): CatalogEntry => ({
  id: `layouts/${layout.slug}`,
  kind: 'layouts',
  slug: layout.slug,
  path: layout.path,
  nameKey: layout.labelKey,
  summaryKey: layout.taglineKey,
  groupKey: LAYOUT_CATEGORIES.find(category => category.id === layout.category)?.labelKey,
  groupId: layout.category,
  atoms: layout.atoms,
  frame: layout.frame ?? DEFAULT_FRAME,
});

const fromRecipe = (recipe: RecipeMetadata): CatalogEntry => ({
  id: `recipes/${recipe.slug}`,
  kind: 'patterns',
  slug: recipe.slug,
  path: recipe.path,
  nameKey: recipe.labelKey,
  summaryKey: recipe.summaryKey,
  atoms: recipe.atoms,
  frame: recipe.frame ?? DEFAULT_FRAME,
});

export const CATALOG: readonly CatalogEntry[] = [
  ...BLOCKS.map(fromBlock),
  ...LAYOUTS.map(fromLayout),
  ...RECIPES.map(fromRecipe),
];

export const entriesOf = (kind: CatalogKind): readonly CatalogEntry[] =>
  CATALOG.filter(entry => entry.kind === kind);

/** One block by its slug, for a hand-picked selection. */
export const blockEntry = (slug: BlockSlug): CatalogEntry => fromBlock(blockBySlug(slug));

export interface CatalogGroup {
  readonly id: string;
  readonly labelKey: PlainTranslationKey;
}

/**
 * The groups a kind files its entries under, in the order the listing shows them, keeping only
 * groups that have something in them. Recipes are not grouped yet, so they have none.
 */
export const groupsOf = (kind: CatalogKind): readonly CatalogGroup[] => {
  const groups: readonly CatalogGroup[] =
    kind === 'blocks' ? BLOCK_CATEGORIES : kind === 'layouts' ? LAYOUT_CATEGORIES : [];
  const entries = entriesOf(kind);
  return groups.filter(group => entries.some(entry => entry.groupId === group.id));
};

/** Looks an entry up by its route path, for the page head. */
export const entryForPath = (path: string): CatalogEntry | undefined =>
  CATALOG.find(entry => entry.path === path);

/** The listing path of a kind: `/blocks`. */
export const listingPath = (kind: CatalogKind): string => `/${kind}`;

/**
 * The Glossa keys that name a kind and explain it, in one place. `recipes.title` is deliberately not
 * here: it names the Recipes website (the footer and docs sidebar link to it), not this category.
 */
export const KIND_TITLE_KEY = {
  blocks: 'gallery.blocks.title',
  layouts: 'gallery.layouts.title',
  patterns: 'gallery.patterns.title',
} as const satisfies Record<CatalogKind, PlainTranslationKey>;

export const KIND_LEDE_KEY = {
  blocks: 'recipes.kinds.blocks',
  layouts: 'recipes.kinds.layouts',
  patterns: 'recipes.kinds.recipes',
} as const satisfies Record<CatalogKind, PlainTranslationKey>;

const ISOLATED = '/preview';

/** Where one entry is shown alone, without the site's header and footer (`pages/preview`). */
export const isolatedPath = (entry: CatalogEntry): string => `${ISOLATED}${entry.path}`;

/** Whether a path without its locale prefix is one of those pages. */
export const isIsolatedPath = (barePath: string): boolean => barePath.startsWith(`${ISOLATED}/`);

/** The entries before and after this one in its category, in the order the listing shows them. */
export function neighboursOf(id: string): { previous?: CatalogEntry; next?: CatalogEntry } {
  const entry = CATALOG.find(candidate => candidate.id === id);
  if (!entry) return {};
  const group = CATALOG.filter(
    candidate => candidate.kind === entry.kind && candidate.groupId === entry.groupId
  );
  const index = group.indexOf(entry);
  return { previous: group[index - 1], next: group[index + 1] };
}
