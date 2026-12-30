# Volt UI Recipes (`apps/recipes`)

Second application in this workspace: https://recipes.voltui.dev. Blocks, layouts and recipes moved here from `voltui.dev/docs/{blocks,layouts,recipes}`.

## Commands

```bash
pnpm dev:recipes        # http://localhost:4300
pnpm build:recipes      # dist/apps/recipes/{client,ssr,analog}
pnpm generate:entry-images   # after the build: the 1200x630 social card of every entry, into the output
pnpm build:all          # docs (apps/web) + Recipes in parallel through Turborepo
pnpm preview:recipes    # wrangler serves dist/apps/recipes/analog/public
pnpm typecheck:recipes
pnpm test:e2e:recipes   # playwright.recipes.config.ts (E2E_SERVER=dev|preview|wrangler)
pnpm check:ssr:recipes  # every route in the worker, fails on a logged error
node scripts/check-seo.mjs --app recipes
```

## Documentation with Doqs (`/docs`)

Recipes is the first site to adopt [Doqs](https://github.com/Andersseen/doqs) (`@doqs/analog`, 0.12; now 0.15) — a dogfooding trial before the same is done on voltui.dev.

- Content: `apps/recipes/src/content/docs` (English), `docs-es`, `docs-uk`; matched by slug. Frontmatter `title`, `description`, `group`, `order`.
- Wiring: `src/doq.paths.ts` (paths + locales, shared with `vite.config.ts`), `app.config.ts` (`doqRoutes` registered **before** `withLocalizedRoutes()`, `provideContent`, `provideDoq`), `lib/doq-i18n.ts` (`provideRecipesDoqI18n()`, built on the adapter both apps share in `packages/shared/doqs/etyma-doq-i18n.ts`: the 0.12 `DoqI18nAdapter` reporting Etyma's locale and translating Doqs's interface text from Glossa — `recipes.doqs.*`, plus existing `ui.docs.*`/`ui.copy.*` keys; Etyma keeps owning the URL prefix, `<html lang>`, canonical, hreflang and the one language switcher), `styles.css` (imports `packages/shared/styles/doqs.css`: `--host-docs-*` mapped onto the Volt tokens, so presets and dark mode apply). voltui.dev adopted the same setup in v1.8; see `docs/doqs-docs.md`.
- SEO: `lib/seo/docs-pages.ts` reads each file's frontmatter, so the page head, sitemap and `llms.txt` use the title/description the reader sees, in each language. `/docs` (the index) stays `noindex`.
- A live recipe inside a guide: `::demo[async-search]` (registered in `app.config.ts`).
- Prerendering: `doqPrerenderRoutes(doqPaths)` prerenders every doc page in all three languages. `scripts/prepare-cloudflare-pages-output.mjs` stores them as `docs/<guide>.html` and lists them in `_routes.json`, so Cloudflare serves them as files, without the worker, with the same security headers (`packages/shared/security-headers.ts`). Their interface text is the one of the deployment; the `/docs` index and unknown `/docs/*` URLs still go through the worker.
- The catalog pages stay server-rendered: with the translations cached a page takes about 0.1 s, the listings read `?q=` and `?category=`, and 63 entries in three languages would pass Cloudflare's limit of 100 rules in `_routes.json`.

Findings for Doqs (to take to the voltui.dev adoption):

1. Doqs always renders its own language selector when more than one locale is published, even with `ownsRouting: true`; a host that already has a switcher ends up with two. Recipes hides `doq-locale-switcher` in `styles.css`. Worth an option upstream (or hiding it whenever `ownsRouting` is set).
1. `ownsRouting: true` is not enough for a client-side language switch: Etyma activates a non-source locale in a `canActivate` guard on the routes `withLocalizedRoutes()` builds, and Doqs registers `/es/docs/*` outside them. Switching to Spanish on a guide moved the URL and the Markdown but left the header and Doqs chrome in English (a direct load was fine). `withEtymaLocale()` in `lib/doq-i18n.ts` adds that guard to each Doqs route — not to an empty-path parent around them, which Angular matches for `/` and renders nothing. Doqs could accept a route guard (or `canActivate`) in its config.
1. `DoqI18nAdapter.translate` covers every Doqs string, but `provideDoqI18n(adapter)` takes a value, so an adapter that injects the host's i18n (Etyma) needs its own factory provider. A `provideDoqI18n(() => adapter)` overload would remove that. Doqs placeholders are `{label}`; Glossa/MF2 are `{$label}`, so the adapter passes params through `t()` rather than formatting the Doqs fallback.
1. `unmatched: 'continue'` leaves the bare `/docs` empty when the host has no page there; Recipes uses the default and lets Doqs render its index.
1. `index.md` produces both `/docs` and a duplicate `/docs/index`; Recipes names it `introduction.md`.
1. Doqs only sets a generic head, so the host's SEO service must own titles/descriptions/JSON-LD (done in `seo.provider.ts`).
1. Vitest 5's module cache breaks Angular JIT inline styles after the first run; `fsModuleCache: false` in `vitest.config.ts`.

## Page cache

A page's HTML is the same for every visitor: the language is in the path, and the theme and install choices are
applied in the browser. So the worker keeps each rendered page for 5 minutes in Cloudflare's Cache API
(`src/server/page-cache.ts`, `middleware/page-cache.ts`, `plugins/page-cache.ts`) and answers `x-page-cache: hit` or
`miss`. Only plain addresses with a 200 are kept: no query, no 404, no redirect, nothing that sets a cookie. The key
carries the build, so a deployment never serves the HTML of another. A text edited in Glossa can take about 10
minutes to show (5 here and 5 in Etyma's catalog cache). **Never render something from a cookie or a request header
in Recipes without excluding that page first;** `e2e/recipes/page-cache.spec.ts` compares the HTML with and without them.

## What the main file carries

About 234 KB compressed; half of it is Angular. `packages/shared/split-dependencies.ts` keeps two packages from adding
what the first screen does not use: it cuts `lumen-icons` into one module per icon (a bundler never splits a module, so
every block's icons travelled together), and lets the unused directives of `angular-movement` be dropped. Both fall back
to the published file, with a build warning, if the package changes shape.

## Listings

`/blocks`, `/layouts` and `/patterns` share one `CatalogBrowser` (`components/catalog-browser/`): a
three-catalog explainer, search (name, summary, category and the Volt atoms an entry uses), category
chips and an A–Z sort. The query lives in the URL (`?q=`, `?category=`, `?sort=name`), so filtered
views can be linked and are server-rendered as-is; `catalog-query.ts` holds the pure filtering, which reads a
word that matches nothing as a typo of one that does, and `catalog-synonyms.ts` what people call things in the
three languages. `catalog-rows.ts` widens the last cards so that no row ends with one alone. The
gallery layout adds `CatalogSidebar` from `lg` up, built on `volt-sidebar-item`. Categories come from
`groupsOf(kind)` in `lib/catalog.ts`; a new block category only needs its entry in
`BLOCK_CATEGORIES` and its Glossa keys.

## Adding a block, layout or recipe

1. Source: `apps/recipes/src/app/{blocks,layouts,patterns}/<name>/<name>.ts`, importing Volt from `'volt'` (rewritten to `@voltui/components` for package mode, and to `Ui*` / `../ui/<component>` for CLI-copy mode) and nothing from the app. A supporting file it imports (`./<name>.data`) sits beside it and is shown under it.
2. Metadata: an entry in `lib/{blocks,layouts,recipes}-metadata.ts` (slug, path, atoms). `lib/catalog.ts` picks it up; routes, cards, sitemap, SEO and redirects derive from the catalog.
3. Page: `pages/(gallery)/<kind>/<slug>.page.ts` using `app-block-showcase` / `app-layout-showcase` / `app-recipe-showcase`. It imports its own source with `?raw` and passes it through `toConsumerSource`, so a visitor downloads the code of the page they opened and no other.
4. Copy: Glossa keys through the `glossa` MCP (`blocks.items.*`, `layouts.items.*`). Recipe names are `recipes.items.*`.
5. Its card shows the entry itself, live: add its `@case` to `components/entry-view.ts` and, if it is not at least 664 px tall at a width of 1180, a `frame` in its metadata (`lib/preview-frame.ts`): `crop` with a narrower width, or `center` for a short one. A test fails on a preview that leaves its frame empty. Previews mount near the screen and are removed when far; the first row is in the server's HTML.
6. `pnpm generate:compositions` (the manifest and the CLI registry `cli/composition-registry.json`: fails if the page, its preview and its copyable source disagree, the source imports something a consumer lacks, or the entry has no English purpose in `packages/shared/lib/composition-guides.ts`), `pnpm generate:seo-files`, `pnpm check:copied-source` (both modes, CLI copy from the CLI tarball), `pnpm test:e2e:recipes`.

The stable catalog id (`blocks/<slug>`, `layouts/<slug>`, `recipes/<slug>` for patterns) is what
`volt composition add` installs; never rename one — agents and consumers' `.volt-compositions.json`
records refer to it.

### What goes in a comment

A composition is copied with its comments, so they speak to whoever adapts it: what to replace, what breaks if a
line goes, and how it behaves for a keyboard, a screen reader or reduced motion. Reasons that only concern this
gallery stay out of the source and are kept here:

- **A block is finished, a layout is a structure.** A block has a brand, sample data and motion. A layout has none of
  them: no logo, no external asset, no chart library, "Your app" as the name.
- **Where both galleries cover a subject, they answer different needs.** Login: the block is a branded card to embed,
  the layout a whole page with single sign-on. Sign-up: one card in one step, or a page in two steps. Dashboard: the
  sales panel of one shop, or an admin structure with filters over a table. Footers: a shop (columns) or documentation
  (sitemap).
- **The sample brands** are Fieldline (project work), Tramo (deploys), Harbor Roasters (coffee by post) and Saltworks
  (an art centre). A new block takes one of them and says something concrete about it.
- **No headline and no pair of buttons appears in two blocks**, and no composition loads a picture from another
  server: `blocks/gallery-copy.spec.ts` checks both. The photo blocks show drawings from `<block>.data.ts`, written
  by `pnpm generate:scenes`, which the page, the CLI and the docs deliver like any other sibling file.
- Drag and drop is left out of the kanban layout, and state handling out of the settings layout, because both are
  behaviour: they belong in patterns.

## Installing with the CLI (`volt composition`, `volt starter`)

The CLI ships the whole catalog. `scripts/generate-compositions.mjs` writes `cli/composition-registry.json`
(ids, folders, files with SHA-256 of the package-mode source, components, packages, the minimum
`@voltui/components` a package-mode copy needs, starters' compositions); `cli/prepare-package.js` copies
the sources into the tarball's `registry/compositions/` and the canonical transforms
(`distribution.ts`, `volt-names.generated.ts`, `consumer-source.ts`), transpiled, into
`registry/canonical/`. Packing fails on a stale registry, a missing file, a hash mismatch, an import a
consumer lacks or a file the copy transform cannot handle. Every composition page shows the command
(`components/composition-cli-install.ts`) in the selected mode, with the availability note of the
`cli.composition` capability until npm serves it; the manual source below it stays.

**Backends.** The registry also carries `backends` and, per unsupported backend, `unsupported` (the
blocking component or nested composition), derived from the complete closure by
`cli/lib/backend-support.js` — never declared on a page. The install panel offers the backend toggle
(ng-primitives / Quartz, experimental) only for entries that support Quartz, adds `--base=quartz` to the
command and the `cli.composition-backends` availability note (plus `cli.composition-quartz-coverage` when the
closure reaches Progress, Slider, Textarea, Navigation Menu or Combobox); an unsupported entry shows which
component keeps it ng-primitives-only and no Quartz command. Today every entry (63 compositions, 2 starters)
supports Quartz, so no page shows a blocker; the branch stays for a future composition that reaches a
family without a Quartz implementation. Package-mode Quartz sources are the canonical
`forBackend(toConsumerSource(raw), 'quartz')` (`@voltui/components/quartz`); copy-mode sources are the
same for both backends (the copied `ui` folder holds the engine).

## Starters (`/starters`)

Two application blueprints in `src/app/starters/<folder>/` (`admin-starter`, `website-starter`), each a few
files that import the compositions they assemble from `../../<kind>/<folder>/` — that import list **is**
the blueprint (`toConsumerSource` turns it into `../<folder>/`, the layout `volt starter add` writes).
Metadata in `lib/starters-metadata.ts`, English purpose and application-owned responsibilities in
`STARTER_GUIDES`. Pages: `pages/starters/index.page.ts`, `starters/website.page.ts`, and
`starters/admin.page.ts` whose children (`starters/admin/*.page.ts`) are the starter's own routes, so the
preview's sidebar really navigates (those child URLs are `noindex`). A starter's source is copyable
product source: no `t()`, excluded from the translation guard like blocks. The consumer harness
(`check:consumer`, phase 4c) installs both with the packed CLI, integrates them by hand
(`e2e/consumer-starters/`), prerenders and hydrates every route and runs `e2e/consumer-starters/starters.spec.ts`;
phase 4d does the same with `--base=quartz` in a separate consumer (both modes), and the starter pages
list the backends from the generated metadata.

## Distribution modes

Every block, layout and pattern page shows its source as the npm package or as a CLI copy, through the transform the
docs site uses (`packages/shared/lib/distribution.ts`); `components/composition-source.ts` renders it. What is shown is
what is copied, the supporting files follow the same switch, and the install commands change with it: package mode
`pnpm add @voltui/components @angular/cdk@<Angular major> <packages>`; copy mode `npx @voltui/cli add <components>` then `pnpm add <packages>`, with
the files in `src/app/<folder>/` importing `../ui/<component>`. The choice is one in-memory store
(`packages/shared/services/distribution-mode.ts`), shared across pages; the server always renders package mode.

`packages/shared/lib/compositions.generated.ts` (`pnpm generate:compositions`, checked by `pnpm check:generated`) lists
every composition with its folder, files, Volt components and npm packages, derived from the page. The MCP server's
`find_compositions` reads it; `check:copied-source`, `check:consumer` (isolated, from the tarballs, plus four
compositions built as an onboarding app) and `check:published` (against npm `latest`) compile it in both modes.

The Sidebar layout used to show the library's own `sidebar.ts`: it is now a consumer shell
(`layouts/sidebar/sidebar.ts`) on the public `volt-sidebar` API, like the other layouts.

## Deploying (manual steps — not done by the PR)

Owner of production deploys: **GitHub Actions** (`deploy-recipes` in `ci.yml`). Do **not** also connect the Pages project to Git.

1. Cloudflare Pages → create project `volt-ui-recipes` (Direct Upload), production branch `main`.
2. Custom domain `recipes.voltui.dev` on that project (DNS CNAME to `volt-ui-recipes.pages.dev`, proxied). Adding the domain in Pages does not create the record when the token lacks DNS access: until the CNAME exists the domain stays `pending` and the docs deploy fails its probe.
3. Repo variable `RECIPES_DEPLOY=true`; secrets `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` already serve the other projects.
4. Merge. `deploy-recipes` runs first; `deploy` (docs) waits for it and also probes `https://recipes.voltui.dev/blocks/hero` before publishing, because the docs build 301-redirects the old gallery URLs there. **Never deploy the docs build before Recipes is live.**
5. Previews: PR builds are verified in CI (`recipes` job); no per-PR Pages preview is configured.

Each app has its own `wrangler.toml` (`apps/web/`, `apps/recipes/`: project name, compatibility date, output directory). Every `wrangler pages` command — the CI deploys, `pnpm preview`, the `wrangler` e2e mode, `check:ssr`, `check:seo` — runs from that app's folder so its file applies; run from the repository root, wrangler would find no config and fall back to the dashboard's settings.

Environment variables: none required (Glossa catalogs are public). Optional analytics is not wired for Recipes.

## Deferred / blocked

- A dedicated Glossa project for Recipes. Not needed today: the shared header, footer, switchers and SEO use the same `nav.*`/`seo.*` keys in both apps, and one project means one generated contract. Everything Recipes-only lives under `recipes.*`, so it can move out in one step if Recipes grows its own copy.
- Recipes-specific OG image (reuses the docs card).

## Patterns (formerly "Recipes")

The third category is **Patterns** — reusable compositions that demonstrate behaviour over time. The product is still _Volt UI Recipes_.

- Routes are `/patterns` and `/patterns/<slug>`. `/recipes[/<slug>]` (and `/es`, `/uk` prefixes) redirect permanently, straight to the new URL, from `renamedSectionRouteRules` in `packages/shared/legacy-redirects.ts`; Nitro emits them into Cloudflare Pages `_redirects`. `voltui.dev/docs/recipes/*` goes to `/patterns/*` in a single hop.
- Catalog entry ids stay `recipes/<slug>` (stable references), the kind is `patterns`, and the source lives in `src/app/patterns/`.
- The label comes from `gallery.patterns.title` (`KIND_TITLE_KEY`). `recipes.title` still says Recipes on purpose: the footer and docs sidebar use it to name the website.
- Glossa token: `.mcp.json` expands `${GLOSSA_TOKEN}` from the process environment, never from `.env`. If it is only in `.env`, the server gets an empty bearer and answers 401; start the agent with `set -a; source .env; set +a` first.

## Sample content

Previews need figures and names to be judged, and none of them are real. The rule:

- A composition that states a figure, quote, rating, customer, certification or price is listed in
  `apps/recipes/src/app/lib/sample-content.ts`. Its page shows a note above the preview (server-rendered, translated)
  and its catalog card a "Sample data" badge.
- Its source opens with a `// Sample content:` comment, so whoever copies it knows what to replace. The comment is the
  whole mechanism in the copy: no runtime label is added to copied components.
- `sample-content.spec.ts` fails when a listed file lacks the comment, or an unlisted composition shows a rating, a
  `$` price, SOC 2, a blockquote or a "2,000+" figure. The check is textual: review a new composition by eye too.
- Submissions, sign-ins and payments are simulated by `fake*` functions the integration notes name.
