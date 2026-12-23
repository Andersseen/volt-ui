/**
 * Recipes: tested compositions that teach an application workflow — validation, async work,
 * recovery — using existing Volt atoms. Not part of `@voltui/components`; you copy the source.
 *
 * | Layout | structure             |
 * | Block  | a finished section    |
 * | Recipe | behaviour over time   |
 *
 * `labelKey` is the recipe's name in the reader's language and `summaryKey` one sentence on what it
 * does. What it teaches and when to use it is in the Workflow patterns guide.
 */
import type { PlainTranslationKey } from '@shared/i18n/i18n';
import type { PreviewFrame } from './preview-frame';

export interface RecipeAtom {
  readonly name: string;
  /** Path on the Volt UI docs site, made absolute (and localized) by `docsUrl`. */
  readonly path: string;
}

export interface RecipeMetadata {
  readonly slug: string;
  readonly labelKey: PlainTranslationKey;
  /** One sentence on what it does, on its card and under its title. */
  readonly summaryKey: PlainTranslationKey;
  readonly path: string;
  /** Volt components the recipe is assembled from, linked back to their own docs. */
  readonly atoms: readonly RecipeAtom[];
  /** How its card frames it; `DEFAULT_FRAME` when left out. */
  readonly frame?: PreviewFrame;
}

const atom = (name: string, slug: string): RecipeAtom => ({
  name,
  path: `/docs/components/${slug}`,
});

export const RECIPES: readonly RecipeMetadata[] = [
  // These three are mirrored in packages/shared/lib/workflow-recipes.ts, which voltui.dev reads to
  // link component pages to them. No import: scripts load this file with Node's type stripping.
  // workflow-recipes.spec.ts fails if the two drift apart.
  {
    slug: 'settings-form',
    labelKey: 'recipes.items.settingsForm',
    summaryKey: 'recipes.summaries.settingsForm',
    path: '/patterns/settings-form',
    frame: { fit: 'crop', width: 940 },
    atoms: [
      atom('VoltSelect', 'select'),
      atom('VoltFormField', 'form-field'),
      atom('VoltInput', 'input'),
      atom('VoltNativeSelect', 'select'),
      atom('VoltSwitch', 'switch'),
      atom('VoltAlert', 'alert'),
      atom('VoltButton', 'button'),
    ],
  },
  {
    slug: 'async-search',
    labelKey: 'recipes.items.asyncSearch',
    summaryKey: 'recipes.summaries.asyncSearch',
    path: '/patterns/async-search',
    frame: { fit: 'center', width: 640 },
    atoms: [
      atom('VoltCombobox', 'combobox'),
      atom('VoltFormField', 'form-field'),
      atom('VoltAlert', 'alert'),
      atom('VoltButton', 'button'),
    ],
  },
  {
    slug: 'data-table',
    labelKey: 'recipes.items.dataTable',
    summaryKey: 'recipes.summaries.dataTable',
    path: '/patterns/data-table',
    frame: { fit: 'center', width: 900 },
    atoms: [
      atom('VoltTable', 'table'),
      atom('VoltPagination', 'pagination'),
      atom('VoltInput', 'input'),
      atom('VoltBadge', 'badge'),
      atom('VoltSkeleton', 'skeleton'),
      atom('VoltAlert', 'alert'),
    ],
  },
  {
    slug: 'live-playground',
    labelKey: 'recipes.items.livePlayground',
    summaryKey: 'recipes.summaries.livePlayground',
    path: '/patterns/live-playground',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      atom('VoltAlert', 'alert'),
      atom('VoltToggleGroup', 'toggle-group'),
      atom('VoltInput', 'input'),
      atom('VoltSwitch', 'switch'),
      atom('VoltButton', 'button'),
    ],
  },
  {
    slug: 'component-explorer',
    labelKey: 'recipes.items.componentExplorer',
    summaryKey: 'recipes.summaries.componentExplorer',
    path: '/patterns/component-explorer',
    frame: { fit: 'center', width: 960 },
    atoms: [
      atom('VoltToggleGroup', 'toggle-group'),
      atom('VoltButton', 'button'),
      atom('VoltBadge', 'badge'),
      atom('VoltSwitch', 'switch'),
      atom('VoltSpinner', 'spinner'),
    ],
  },
  {
    slug: 'section-nav',
    labelKey: 'recipes.items.sectionNav',
    summaryKey: 'recipes.summaries.sectionNav',
    path: '/patterns/section-nav',
    frame: { fit: 'center', width: 940 },
    atoms: [atom('VoltSeparator', 'separator')],
  },
];

/** Looks a recipe up by its route segment. Throws on a miss: the callers' slugs are typos the build should surface. */
export function recipeBySlug(slug: string): RecipeMetadata {
  const recipe = RECIPES.find(entry => entry.slug === slug);

  if (!recipe) {
    throw new Error(`Unknown recipe: ${slug}`);
  }

  return recipe;
}
