import { fileURLToPath } from 'node:url';
import { doqPrerenderRoutes } from '@doqs/analog/config';
import { doqDeterministicMarkdown } from '@doqs/analog/vite';
import analog from '@analogjs/platform';
import tailwindcss from '@tailwindcss/vite';
import {
  etymaCatalogSnapshot,
  etymaRemoteContract,
  etymaRemoteValidation,
} from '@etyma/tooling/vite';
import { defineConfig } from 'vite';
import { doqPaths } from './src/doq.paths.ts';
import { resolve } from 'path';
import { catalogUrl, I18N_PROJECT } from '../../packages/shared/i18n/project.ts';
import { renamedSectionRouteRules } from '../../packages/shared/legacy-redirects.ts';
import { RECIPES } from './src/app/lib/recipes-metadata.ts';
import {
  freshRouteTablePlugin,
  noMarkdownDepsPlugin,
  rawTypeScriptPlugin,
  serverModeChunksPlugin,
} from '../../packages/shared/vite-plugins.ts';
import {
  pureMovementListPlugin,
  splitIconsPlugin,
} from '../../packages/shared/split-dependencies.ts';

/**
 * Volt UI Recipes (https://recipes.voltui.dev).
 *
 * A second Analog application in the same workspace. `root` points Analog at `apps/recipes/`,
 * so the page glob, `index.html`, `src/main.ts` and `public/` are all this app's own, and
 * Analog's Nitro output lands in `dist/apps/recipes/analog/` — never in the Volt UI site's
 * `dist/apps/recipes/analog/`. `workspaceRoot` is the repository, which is what keeps `dist/` shared.
 *
 * The library and the theme tokens are not copied: `volt` and `@shared` resolve to the same
 * sources the docs site compiles.
 */
const APP = fileURLToPath(new URL('.', import.meta.url));
const REPO = resolve(APP, '../..');

export default defineConfig(() => ({
  root: APP,
  // Expose PUBLIC_* env vars to import.meta.env (not a Vite default prefix).
  envPrefix: ['VITE_', 'PUBLIC_'],
  // Read from the repository root, where the committed `.env` conventions live.
  envDir: REPO,
  ssr: {
    noExternal: ['@analogjs/router', '@etyma/analog', '@etyma/angular', '@etyma/core'],
  },
  optimizeDeps: {
    // `@analogjs/content` (which Doqs renders through) imports `front-matter`, a CommonJS package. pnpm does
    // not hoist it, so the dev server would serve it raw ("does not provide an export named 'default'") and
    // the app would never bootstrap. Production builds bundle it, so only `vite dev` hits this.
    include: ['@analogjs/content > front-matter'],
  },
  plugins: [
    freshRouteTablePlugin(),
    noMarkdownDepsPlugin(),
    serverModeChunksPlugin(),
    rawTypeScriptPlugin(),
    splitIconsPlugin(),
    pureMovementListPlugin(),
    // The same Glossa project as the docs site (see packages/shared/i18n/project.ts), so one contract file
    // serves both applications and neither can be built against a different catalog.
    etymaRemoteContract({
      source: catalogUrl(I18N_PROJECT.sourceLocale),
      output: resolve(REPO, 'packages/shared/i18n/etyma.generated.ts'),
    }),
    etymaRemoteValidation({
      remote: I18N_PROJECT.remote,
      locales: I18N_PROJECT.locales,
      sourceLocale: I18N_PROJECT.sourceLocale,
    }),
    // The catalogs this deployment starts with, in the server bundle only (packages/shared/i18n/i18n.ts).
    etymaCatalogSnapshot({ remote: I18N_PROJECT.remote, locales: I18N_PROJECT.locales }),
    tailwindcss(),
    // Renders Markdown one file at a time so heading ids (`usage-1`) do not differ between builds.
    doqDeterministicMarkdown(),
    analog({
      ssr: true,
      workspaceRoot: REPO,
      // Required by Doqs for code blocks, tabs and demos.
      content: { highlighter: 'prism' },
      // The documentation is prerendered (every locale); the catalog pages stay server-rendered.
      prerender: { routes: async () => doqPrerenderRoutes(doqPaths) },
      nitro: {
        preset: 'cloudflare-pages',
        // Names this build in the page cache (src/server/page-cache.ts), so no deployment serves another's HTML.
        replace: { __PAGE_CACHE_BUILD__: JSON.stringify(Date.now().toString(36)) },
        // The Patterns category was called Recipes: every old /recipes URL redirects, in every locale.
        routeRules: renamedSectionRouteRules({
          locales: I18N_PROJECT.locales,
          sourceLocale: I18N_PROJECT.sourceLocale,
          slugs: RECIPES.map(recipe => recipe.slug),
        }),
        externals: {
          inline: ['@analogjs/router'],
        },
      },
    }),
  ],
  resolve: {
    dedupe: ['@analogjs/router'],
    alias: {
      volt: resolve(REPO, 'packages/volt/src/public-api.ts'),
      '@shared': resolve(REPO, 'packages/shared'),
    },
  },
  build: {
    // Analog's Nitro step reads the client build from `<workspace>/dist/<root>/client`.
    outDir: resolve(REPO, 'dist/apps/recipes/client'),
    emptyOutDir: true,
  },
  server: {
    fs: { allow: [REPO] },
  },
}));
