import type { Routes } from '@angular/router';
import { provideContent, withMarkdownRenderer } from '@analogjs/content';
import { defineDoqConfig, doqRoutes, provideDoq } from '@doqs/analog';
import { doqPaths } from '../../doq.paths';
import { provideRecipesDoqI18n, withEtymaLocale } from '../lib/doq-i18n';
import { DOC_PAGES } from '../lib/seo/docs-pages';
import { DOC_PAGES_DATA } from '../lib/seo/seo-catalog';
import { AsyncSearchRecipe } from '../patterns/async-search/async-search';
import { DataTableRecipe } from '../patterns/data-table/data-table';
import { SettingsFormRecipe } from '../patterns/settings-form/settings-form';

/**
 * The documentation region (https://github.com/Andersseen/doqs). Doqs owns the Markdown pages below
 * /docs; the header, footer, theme and language switch stay this app's. `landmark: 'host'` because
 * app.ts already renders the one `<main>`. An unknown /docs URL
 * gets Doqs's own not-found view (the page head marks it noindex in seo.provider.ts).
 */
const doqConfig = defineDoqConfig({
  ...doqPaths,
  landmark: 'host',
  // Live patterns inside the guides (`::demo[async-search]`, Workflow patterns).
  demos: {
    'async-search': AsyncSearchRecipe,
    'settings-form': SettingsFormRecipe,
    'data-table': DataTableRecipe,
  },
});

/** Everything Doqs needs lives on this lazily loaded route (see docs-region.ts). */
export const DOCS_ROUTES: Routes = [
  {
    path: '',
    providers: [
      provideContent(withMarkdownRenderer()),
      provideDoq(doqConfig),
      provideRecipesDoqI18n(),
    ],
    data: { [DOC_PAGES_DATA]: DOC_PAGES },
    children: withEtymaLocale(doqRoutes(doqConfig)),
  },
];
