import type { PlainTranslationKey } from '@shared/i18n/i18n';

/**
 * The application starters: complete screens assembled from existing blocks, layouts and patterns.
 *
 * A starter is a blueprint, not another catalog: its source lives in `src/app/starters/<folder>/` and
 * the compositions it needs are read off its imports by scripts/generate-compositions.mjs. The CLI
 * installs one with `volt starter add <slug>`; the Recipes `/starters` pages show it running.
 */
export interface StarterMetadata {
  readonly slug: 'admin' | 'website';
  readonly folder: string;
  /** Public route on the Recipes origin, without a locale prefix. */
  readonly path: string;
  readonly labelKey: PlainTranslationKey;
  readonly taglineKey: PlainTranslationKey;
}

export const STARTERS: readonly StarterMetadata[] = [
  {
    slug: 'admin',
    folder: 'admin-starter',
    path: '/starters/admin',
    labelKey: 'starters.admin.name',
    taglineKey: 'starters.admin.tagline',
  },
  {
    slug: 'website',
    folder: 'website-starter',
    path: '/starters/website',
    labelKey: 'starters.website.name',
    taglineKey: 'starters.website.tagline',
  },
];

export function starterBySlug(slug: StarterMetadata['slug']): StarterMetadata {
  const found = STARTERS.find(starter => starter.slug === slug);
  if (!found) throw new Error(`Unknown starter "${slug}"`);
  return found;
}

/** The listing path. */
export const STARTERS_PATH = '/starters';
