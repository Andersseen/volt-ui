import { DOC_PAGES } from './docs-pages';
import { APP_ENTRIES, docEntry, type SeoEntry } from './seo-catalog';

/**
 * The full list of indexable routes, for the sitemap and `llms.txt`. The application must not import
 * it: it carries the text of every guide.
 *
 * The bare /docs index is a table of contents, not content worth indexing: it stays noindex.
 */
export const SEO_ENTRIES: readonly SeoEntry[] = [...APP_ENTRIES, ...DOC_PAGES.map(docEntry)];
