import { CATALOG, listingPath, type CatalogKind } from '../catalog';
import type { DocPage } from './docs-pages';
import { STARTERS, STARTERS_PATH } from '../starters-metadata';

/**
 * Every public, indexable route of Volt UI Recipes, derived from the catalog.
 *
 * The runtime head (`provideSeo`), the sitemap and `llms.txt` all read these entries, so a route
 * cannot be in one and missing from another. A new catalog entry is indexed with no extra step.
 *
 * The guides are not in `APP_ENTRIES`: their titles come from the Markdown, which only the
 * documentation region downloads. It passes them on as route data; `seo-index.ts` has the full list
 * for the build-time generators.
 *
 * Not listed on purpose: anything under a locale prefix (the generators add those).
 */
export type SeoEntry =
  | { readonly kind: 'home'; readonly path: '/' }
  | { readonly kind: 'listing'; readonly path: string; readonly section: CatalogKind }
  | { readonly kind: 'entry'; readonly path: string; readonly id: string }
  | { readonly kind: 'doc'; readonly path: string; readonly page: DocPage }
  | { readonly kind: 'starters'; readonly path: string }
  | { readonly kind: 'starter'; readonly path: string; readonly slug: string };

const KINDS: readonly CatalogKind[] = ['blocks', 'layouts', 'patterns'];

export const APP_ENTRIES: readonly SeoEntry[] = [
  { kind: 'home', path: '/' },
  ...KINDS.map((section): SeoEntry => ({ kind: 'listing', path: listingPath(section), section })),
  ...CATALOG.map((entry): SeoEntry => ({ kind: 'entry', path: entry.path, id: entry.id })),
  // The starters and their landing pages; the preview's inner routes (/starters/admin/settings) are
  // demonstrations of the starter's own navigation and stay noindex.
  { kind: 'starters', path: STARTERS_PATH },
  ...STARTERS.map((starter): SeoEntry => ({
    kind: 'starter',
    path: starter.path,
    slug: starter.slug,
  })),
];

/** Route data key under which the documentation region hands its pages to the page head. */
export const DOC_PAGES_DATA = 'docPages';

export const docEntry = (page: DocPage): SeoEntry => ({ kind: 'doc', path: page.path, page });

export function seoEntryFor(barePath: string): SeoEntry | undefined {
  return APP_ENTRIES.find(entry => entry.path === barePath);
}
