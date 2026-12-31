# AGENTS.md — Volt UI

## Project overview

Volt UI is an Angular component library inspired by shadcn/ui, built on top of [ng-primitives](https://ng-primitives.dev).

- **Monorepo layout**: Angular workspace with two apps — Volt UI docs (`volt-ui`, `apps/web/`, voltui.dev) and Volt UI Recipes (`apps/recipes/`, recipes.voltui.dev) — plus `packages/shared/` and one library (`packages/volt` published as `@voltui/components`).
- **Docs app**: AnalogJS + file-based routing + Vite + Tailwind CSS v4.
- **CLI**: `cli/` contains a Node CLI for copying components into consumer projects (`@voltui/cli`).
- **Package manager**: pnpm (`packageManager: pnpm@10.30.1`).

## Tech stack

- Angular 22 in the workspace (zoneless, standalone components, signals); the package supports 21.2+ and 22 — `pnpm check:angular-compat <major>` proves each against the packed tarball
- AnalogJS 2.x (`@analogjs/platform` 2.9, `@analogjs/router` 2.6; docs app, SSR, file router)
- Vite 8 + `@tailwindcss/vite`
- Tailwind CSS v4 (CSS-only configuration, no `tailwind.config.js`)
- ng-primitives (primitive behaviors / accessibility; pinned in `package.json`, peer range in `packages/volt/package.json`)
- class-variance-authority (CVA) for component variants
- Vitest + `@testing-library/angular` + Playwright

## Key commands

```bash
# Install dependencies
pnpm install

# Dev server for docs
pnpm dev

# Build docs app
pnpm build

# Build Angular library
pnpm build:lib

# Typecheck
pnpm typecheck

# Lint
pnpm lint

# Unit tests
pnpm test:run

# Full CI pipeline
pnpm test:all
```

## Code conventions

- Use **standalone components**; no NgModules.
- Use **OnPush** change detection everywhere.
- Prefer **signals**: `input()`, `output()`, `model()`, `computed()`.
- Boolean inputs must use `booleanAttribute`:
  ```ts
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  ```
- Number inputs should use `numberAttribute` when appropriate.
- Component variants should use **class-variance-authority** (see `button.ts`, `badge.ts`, `toggle.ts`).
- Library components live in `packages/volt/src/lib/components/<name>/` with a barrel `index.ts`.
- Export every public component from `packages/volt/src/public-api.ts`.
- The docs app imports the library via the `volt` alias (mapped to `packages/volt/src/public-api.ts`).

## Two applications

|                       | Volt UI (docs)                                          | Volt UI Recipes                                                                                   |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Origin                | https://voltui.dev                                      | https://recipes.voltui.dev                                                                        |
| Root                  | `apps/web/` (`apps/web/vite.config.ts`)                 | `apps/recipes/` (`apps/recipes/vite.config.ts`)                                                   |
| Owns                  | component docs, API, theming, Theme Studio, AI/MCP docs | copyable **blocks**, **layouts**, **recipes** (live preview, source, install, related components) |
| Dev / build / preview | `pnpm dev` / `build` / `preview`                        | `pnpm dev:recipes` / `build:recipes` / `preview:recipes`                                          |
| Typecheck / e2e       | `pnpm typecheck` / `pnpm test:e2e`                      | `pnpm typecheck:recipes` / `pnpm test:e2e:recipes`                                                |
| Output                | `dist/analog/public`                                    | `dist/apps/recipes/analog/public`                                                                 |
| Cloudflare Pages      | `volt-ui`                                               | `volt-ui-recipes`                                                                                 |

## Monorepo (pnpm workspace + Turborepo)

```text
apps/web          Volt UI docs (@voltui/web)        voltui.dev
apps/recipes      Volt UI Recipes (@voltui/recipes) recipes.voltui.dev
packages/volt     @voltui/components (published library; ng-packagr)
packages/shared   source both apps import as @shared/* (private)
cli/              @voltui/cli and @voltui/agent (own release flow, outside the workspace)
```

`pnpm-workspace.yaml` lists `apps/*` and `packages/*`; dependencies stay in the root `package.json` (one version of Angular for everything). `turbo.json` defines `dev`, `build`, `typecheck`, `preview` for the two apps; root scripts wrap it (`pnpm build`, `pnpm build:recipes`, `pnpm build:all` builds both in parallel). An app's package scripts `cd ../..` first because the repo tooling is root-relative. Turbo never caches builds (Glossa catalogs are fetched at build time).

`packages/shared/` holds only what both need and is imported as `@shared/*`: i18n (one Glossa project, one generated contract), theme presets and `styles/site.css` (the token imports), the code panel, copy button, theme/language switchers, SEO service and URL helpers. Neither app imports the other's private directories; the one sanctioned bridge is `packages/shared/legacy-redirects.ts`, built from the Recipes catalog.

Recipes also has two application **starters** (`src/app/starters/`, `/starters`): blueprints whose imports name the compositions they assemble. The CLI ships every composition and starter (`volt composition …`, `volt starter …`) from `cli/composition-registry.json`, generated by `pnpm generate:compositions` — see `docs/recipes-app.md` and `CLI.md`.

Recipes also hosts its own guides at `/docs`, written in Markdown (en/es/uk) and rendered by Doqs (`@doqs/analog`) — see `docs/recipes-app.md`. Recipes shows what you can **build**; it never re-documents a component's API (that is voltui.dev, linked with absolute URLs). Blocks, layouts and patterns stay copyable source, never `@voltui/components` exports. To add one, see `docs/recipes-app.md`; to deploy, same file. Old `/docs/{blocks,layouts,recipes}/*` URLs 301 to Recipes (`packages/shared/legacy-redirects.ts`).

## Documentation pages and Doqs

Some voltui.dev documentation pages are Markdown served by Doqs (`@doqs/analog`), at the URLs they always
had: the introduction, themes, customization and the Form Field, Input, Checkbox and Select pages, in
en/es/uk. The rest are host Angular pages. Architecture, migration matrix and the procedure to migrate the
next page: `docs/doqs-docs.md`. Edit the authored Markdown in `apps/web/src/authoring/docs*`, never the
generated `apps/web/src/content/docs*` (`pnpm docs:content`; CI runs `pnpm docs:content:check`).

## Docs site rules

These apply to everything under `apps/web/src/app/` (the official site), not to the library itself.

- **The site is built from Volt UI atoms only.** Every UI brick — button, link-as-button,
  card, panel, badge, chip, input, toggle, tabs, progress, separator — is a Volt component
  (`volt-button`, `a[voltButton]`, `volt-card`, `volt-badge`, `volt-toggle-group`, …). Never
  hand-style a `<button>`, an `<a class="inline-flex … rounded-md">` or a bordered `<div>` card
  in a page. Layout (grid, flex, spacing), typography and purely decorative marks (a swatch, a
  divider line) are fine. If an atom is missing or cannot express what the site needs, fix or
  extend the library first (its own ripple effects apply) — the site is Volt's showcase, and a
  custom brick there hides exactly the gap a consumer would hit.
- **Small components, single responsibility.** One component does one job. Split a section into
  an orchestrator that owns state, effects and layout, and presentational children that take
  `input()`s and emit `output()`s; keep static data (steps, items, code samples) in its own file.
  If a template grows past roughly 80 lines, or a file mixes state, browser observers and markup
  for several pieces, split it. Group a section's parts in one folder (see
  `apps/web/src/app/components/landing/{pillars,playground,steps}/`).

### Volt-first for voltui.dev itself

> If Volt UI already provides an atom or interaction primitive for the responsibility, voltui.dev
> uses the Volt public API instead of rebuilding that responsibility with raw Tailwind or by
> importing `ng-primitives` directly.

- **Before writing site UI, search the catalog** (the `volt-ui` MCP, `list_components`, or
  `apps/web/src/app/lib/component-metadata.ts`) for an existing responsibility. Hand-written equivalent UI
  needs an explicit reason. This does not apply to `packages/volt/src/lib/**` — the library cannot
  implement Button using Button.
- **Prefer Volt responsibility, not Volt tag count.** Native HTML stays correct where Volt has no
  equivalent, or the native element is the point: a route-backed tab strip is a set of real
  anchors because the router owns selection (middle-click, SSR deep links). Don't force a stateful
  `volt-tabs` over the Router.
- **`pnpm check:dogfood`** enforces the mechanical part in CI: no `ng-primitives` imports under
  `apps/web/src/app`, no `<button>` without a Volt directive, no button-like anchors or hand-styled card
  tiles. It skips `blocks/`, `layouts/` and `lib/snippets/` (source the site displays for
  consumers to copy) and the live demo in a code panel. An exception goes in `EXCEPTIONS` in
  `scripts/check-dogfood.mjs`, naming the file, the tag and the reason.
- **`specs/dogfood-inventory.md`** (`pnpm generate:dogfood`) lists, per atom, whether the real
  application uses it or only a demo page does. Real use is stronger evidence than a Storybook
  story; it is not a reason to put an atom on the site the site has no use for.
- **When Volt can't express what the site needs, that is dogfood evidence.** Reproduce it, decide
  whether the site misuses the atom, and if the public API genuinely falls short add a failing
  library test and the smallest backwards-compatible fix (plus a Storybook state if relevant)
  rather than working around it with raw Tailwind.
- **Reviewing any PR that touches `apps/web/src/app/**`**: did we reuse an existing atom? did we bypass Volt
  with ng-primitives? did we duplicate Volt styling? is the raw native HTML intentional? does the
  site expose a missing Volt API that belongs upstream?

## Headless backends

Volt's behaviour contract is its own; the headless engine is an implementation detail. The default is
ng-primitives (`@voltui/components`). `@voltui/components/quartz` is an **opt-in, experimental** secondary
entry point on Quartz Headless (`@quartz-headless/*`, optional peers) that covers both application starters and every
Recipes composition (63/63): Quartz implementations in `lib/quartz/<name>/` plus every engine-free family re-exported from
the same source. It now covers every Volt family (45 of 45: 34 Quartz implementations, 11 engine-free), so none stays ng-primitives only. Which family works
with which engine is **derived**, never typed: `cli/lib/backend-support.js` classifies each family from what its code
imports (shared / separate / ng-primitives-only) and fails `pnpm manifest`, `pnpm generate:compositions` and
`pnpm generate:backend-support` when an entry point and the classification disagree; deliberate export differences live in
`lib/quartz/contract-exceptions.json` with a reason. Compositions and starters support Quartz only when their whole closure
does (`volt composition|starter add --base=quartz`).

- Sources: `packages/volt/src/lib/quartz/<name>/`, exported from `packages/volt/src/quartz-api.ts`; ng-packagr entry
  `packages/volt/quartz/ng-package.json`. Same selectors, inputs, models, outputs and Tailwind classes as the default
  component; the wrapper writes the `data-checked|indeterminate|selected|disabled` hooks itself (never style `data-qz-*`).
  Keep the Volt `ControlValueAccessor` wrapper — do not add `@quartz-headless/primitives/forms` (two CVAs).
- A component may import only one implementation of a selector. The primary entry must never import Quartz and the Quartz
  entry must never import ng-primitives; `node scripts/check-quartz-consumer.mjs <angular>` proves it on the packed tarball.
- Contract: `packages/volt/testing/{headless,group,disclosure,selection,application,coverage}-contract.ts` run against both engines
  (`lib/quartz/ngp-and-quartz*.spec.ts`); `backend-parity*.spec.ts` compare attributes, classes and the public API. A new
  Quartz component needs a row in both.
- Differences between the two APIs (exports, inputs, outputs, accepted types) are data: `lib/quartz/contract-exceptions.json`,
  one reason and one class per kind of difference. `pnpm generate:api-reference` and `pnpm generate:backend-support` fail on
  one that is not recorded; never describe a difference only in prose.
- Visual parity: `e2e/visual-parity` (`pnpm test:e2e:parity`, `pnpm check:visual-parity`) loads each family's docs demo with
  both engines in one browser and compares elements, computed styles and pixels. A family needs a fixture in
  `inventory.json`; a difference meant to stay goes in its `known` list with a reason. See `docs/headless-backends.md`.
- CLI: `volt init|add|composition|starter --base=ng-primitives|quartz`, recorded in `volt.json` / `.volt-compositions.json`;
  the manifest `backends` field and the registry's `backends`/`unsupported` come from the classification. Unsupported pairs
  are rejected before any write, never silently generated with the other engine. See `docs/headless-backends.md`.

## Theme system

- Theme tokens are CSS custom properties in `packages/volt/src/themes/core.css`.
- Avoid recursive CSS variables; theme-source variables use the `--volt-*` prefix (e.g. `--volt-shadow-sm`).
- Tailwind `@theme inline` maps to those source variables (e.g. `--shadow-sm: var(--volt-shadow-sm);`).
- Components should use Tailwind utilities (`bg-primary`, `rounded-md`, `shadow-lg`) instead of `bg-[var(--primary)]` or `shadow-[var(--shadow-lg)]`.
- Color presets: `volt`, `ember`, `sage`, `dusk`, `glacier`.
- Style presets: `sharp`, `soft`, `brutal`, `ghost`, `retro`.

## Site copy and translations

The docs site is published in English, Spanish and Ukrainian. **Every string a visitor
reads is reached through `t()`** — there is no second convention, and
`packages/shared/i18n/no-hardcoded-copy.spec.ts` fails the build if one appears.

Translation content is managed by **Glossa**, not this repo:

- Runtime catalogs come from `https://glossa.andersseen.dev/i18n/volt-ui`. The browser asks it directly
  (`packages/shared/i18n/i18n.ts`, `defineRemoteI18n` + `createHttpMessageLoader`), only when the visitor
  switches language. Volt UI does not store production translation content in the repository, and has no
  sync script or client for it.
- **No server render waits for Glossa.** The cache is Etyma's, switched on in `packages/shared/i18n/i18n.ts`
  (`createHttpMessageLoader` with `cache`, `cloudflareCatalogStore()` and `fallback`); Volt has none of its
  own, so do not add one. A page renders with the worker's memory, else Cloudflare's Cache API (one per data
  center), else the copy the deployment was built with (`etymaCatalogSnapshot` in each `vite.config.ts`,
  downloaded from Glossa during `vite build`, never committed, never sent to the browser). A copy older than
  5 minutes is replaced in the background (3 s limit) for the next visitor, so an edit in Glossa shows after
  about 5 minutes and one visit, and an outage changes nothing. The dev server and the browser skip the
  cache: an edit shows on reload. The renewal outlives the response only because `src/main.server.ts` passes
  the request to the app (`provideServerContext`). `pnpm check:i18n-cache` proves all of it on a built app:
  a slow translation server, a failing one, and an edited text.
- The typed message contract (`packages/shared/i18n/etyma.generated.ts`) is generated at `vite dev`/
  `vite build` time by `@etyma/tooling`'s `etymaRemoteContract()` plugin, wired in
  `vite.config.ts`. It carries the exact keys, the `{$variables}` each source message takes,
  and the raw MF2 functions they reach (`{$year :number}`) — never translation values. It is
  committed so `pnpm typecheck`,
  the editor's TS server, and a build during a Glossa outage all still have a last-known
  contract. **Do not hand-edit it.** After a source-locale key is added or removed through
  Glossa, restart `pnpm dev` or run `pnpm build` so Etyma refreshes it — there is no watcher
  for this.
- For translation changes (adding, editing, or reading a key), use the **`glossa`** MCP
  server (`.mcp.json`) — tools include `get_project`, `list_catalogs`, `get_translation`,
  `set_translation`. It needs `GLOSSA_TOKEN` exported in the shell that starts your agent
  (see `.env.example`); the token is a developer/agent secret, never committed, never bundled
  into the site, and not required for the site itself to build or run. Read a translation
  before overwriting it — Glossa has revision/concurrency protection.
- `t()` is typed against the generated contract, so `t('nav.dcos')` does not compile, nor do
  `t('language.current')` without `{ name }` or `t('footer.rights', { year: new Date() })`.
  `pnpm typecheck` runs `ngc` as well as `tsc` so this reaches template calls too; `tsc`
  alone never reads a template. `packages/shared/i18n/i18n.typecheck.ts` keeps those guarantees
  from silently eroding — don't annotate `injectAppI18n()`'s return type, which would erase
  the per-key params.
- Static data — the component catalog, the blocks and layouts metadata, the sidebar — carries
  `PlainTranslationKey` fields (`labelKey`, `descriptionKey`, …), never text: keys whose
  message has no variables, so `t(item.labelKey)` is always callable. A `const` has no
  injector and so can never call `t()` itself.
- A sentence containing inline code, emphasis or a link stays **one** key and uses
  `<app-prose>`, which reads Markdown-style marks: `` `code` ``, `**bold**`,
  `[text](/docs/path)`. Splitting a sentence at its markup produces fragments no translator
  can reassemble. A message with variables is translated by the caller, which checks its
  params: `<app-prose [text]="t('guide.mcpPage.mcpBody', { url })" />`.
- `packages/shared/i18n/__fixtures__/{en,es,uk}.json` is a **test-only** snapshot the unit test
  suite mocks `fetch` against (see `test-setup.ts`), so component specs that render real
  copy don't need a live Glossa connection. It is never imported by production code and can
  drift from Glossa between refreshes — it is not a source of truth for content.

Do not recreate any of this: no `scripts/glossa/`, no `GlossaClient`/`GlossaService`, no
local sync state. Glossa owns catalog storage and parity across locales; Volt only owns the
config that connects to it.

Two kinds of text are deliberately **not** translated:

| Not translated                                               | Why                                                                                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/recipes/src/app/{blocks,layouts,patterns,starters}/**` | Read with `?raw` and shown as source to copy. A `t()` call would break in a consumer's project, which has no `Translations`.          |
| The live demo inside `<app-code-panel>`                      | It is an exhibit of the code shown beside it. A demo reading "Manzana" next to a snippet saying `Apple` looks broken, not translated. |

The guard recognises both structurally; the handful of specimens that sit outside a code
panel are listed with their reasons at the top of `no-hardcoded-copy.spec.ts`.

## CI catalogs and workflow policy

Pull-request CI builds both apps from the committed catalog snapshots, never live Glossa
(`VITE_I18N_REMOTE` + `.github/actions/i18n-fixtures`); deployments must read Glossa. External Actions are pinned to
commit SHAs and `pnpm check:workflows` enforces permissions and deploy/publish gates. Details: `RELEASING.md`,
"Translation catalogs" and "Workflow policy".

## Testing

> Coverage is a side effect of meaningful tests, not their purpose.

A component is verified when its public consumer contract is observed through the DOM and, where
browser behaviour matters, in a real browser — see [`specs/TESTING.md`](specs/TESTING.md) (the
contracts, the Stateful Value Contract, the layers) and [`specs/state-ownership.md`](specs/state-ownership.md)
(who owns each value; why `mirrorValue()` is applied where it is). `specs/behavioral-contracts.md` is the
generated map of which test proves which contract (`pnpm generate:behavior-matrix`).

- Component specs: Vitest + `@testing-library/angular` + `userEvent`, zoneless, queries by role / label,
  assertions on `aria-*`, `data-*`, the native value. Not on signals or implementation classes.
- Anything a browser must prove (focus, keyboard, pointer geometry, portals, drag and drop, computed
  styles) goes in `e2e/contracts` (`pnpm test:e2e:contracts`), run against the built package in
  Chromium, Firefox and WebKit.
- A bug fix reproduces the bug in a failing test first. Ask whether it corresponds to a public state
  story (Pressed, Disabled, Invalid, Loading, Empty) and add it to Storybook and to `REQUIRED_STATES`
  in `scripts/check-storybook.mjs` if so.

## Adding or editing a component

1. Create/edit files under `packages/volt/src/lib/components/<name>/`.
2. Update `packages/volt/src/public-api.ts` if it is a new public export.
3. Add/update the documentation page: the host page `apps/web/src/app/pages/(components-docs)/docs/components/<name>.page.ts`, or, for a page already migrated to Doqs (Form Field, Input, Checkbox, Select), its Markdown in `apps/web/src/authoring/docs*/components/<name>.md` in all three languages, then `pnpm docs:content` (see `docs/doqs-docs.md`).
4. Add/update source-code snippet exports in `apps/web/src/app/lib/snippets/index.ts` and `apps/web/src/app/lib/snippets/usage.ts`.
5. Add real unit tests using `@testing-library/angular` or `TestBed` (not just string checks).
6. Run `pnpm typecheck`, `pnpm lint`, `pnpm test:run`, and `pnpm build:lib`.
7. Regenerate the CLI manifest with `pnpm manifest` when component files change.
8. Add `stories/components/<name>.stories.ts` and an entry in `stories/_docs/component-guides.mjs` (with `COMPONENT_RELATIONS` if it is routinely confused with another), then `pnpm generate:storybook-docs` and `pnpm generate:agent-skills` (see "Storybook" and "AI tools for consumers").

## Search and discovery (SEO)

The site's search metadata is written during server rendering from one catalog, so a page cannot be in the sitemap and missing from the head (or the other way round).

- `apps/web/src/app/lib/seo/site.ts` — `SITE_ORIGIN` (`https://voltui.dev`, the only production origin), the social image and locale-aware path helpers. `seo.spec.ts` fails if the previous origin reappears anywhere in the repository.
- `apps/web/src/app/lib/seo/seo-catalog.ts` — every indexable route and where its title/description comes from. Components, blocks, layouts and recipes are derived from their catalogs; only guide pages are listed by hand. A new component gets metadata with no extra step.
- `apps/web/src/app/lib/seo/seo.provider.ts` + `seo.service.ts` — after each navigation, write title, description, Open Graph, Twitter and JSON-LD for the page and language on screen. **`@etyma/analog` owns `<html lang>`, the canonical link and `hreflang`**: never add a second writer.
- Titles and descriptions are Glossa keys (`seo.*`; patterns such as `seo.component.title` take `{$name}`). Add them with the Glossa MCP, one key across all three locales back to back (builds validate the live catalogs), then refresh the contract with `pnpm dev`/`pnpm build`.
- `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` (and the same three in `apps/recipes/public/`) are generated by `pnpm generate:seo-files` (covered by `pnpm check:generated`). `llms.txt` is a convention for tools, not a ranking signal; search visibility only needs the site to stay crawlable, so keep `robots.txt` permissive (OAI-SearchBot included).
- `pnpm check:seo` fetches representative pages from the built worker (or `--url` a running server) and checks the raw HTML: one title, description, canonical and hreflang set, Open Graph/Twitter, valid JSON-LD, `lang`, the 404 behaviour and the crawler files. CI runs it in the SSR job.
- A path no page claims ends in `apps/web/src/app/pages/[...not-found].page.ts`: a page in the language of the URL that answers 404 without canonical or hreflang links (Etyma's `notFoundPage` guard) and with a `noindex, follow` robots tag. Etyma keeps the catch-all behind every other route, so its localized redirects (`/es/docs` → `/es/docs/introduction`) still win; `e2e/not-found.spec.ts` proves both. `/en/…` is a 301 to the unprefixed URL. All of it needs the request and response that `src/main.server.ts` hands over with `provideServerContext`.
- `apps/web/public/og.png` (1200×630) is rendered by `node scripts/generate-og-image.mjs`; re-run it only if the card changes. Every Recipes block, layout and pattern has its own card, drawn from its preview after each build (`pnpm generate:entry-images`, in CI and in the deployment; never committed). A build without that step answers `/og/*` with the site's card.

## Site search

`apps/web/src/app/components/search/` (Ctrl/⌘ + K) searches page names, one list of synonyms in the three languages (`COMPONENT_SEARCH_TERMS`
in `lib/component-search.ts`, shared with the component listing; guides in `lib/search/search-pages.ts`) and the sections of every page. The
sections are `/search/<locale>.json`, written by `scripts/generate-search-index.mjs` at the end of `pnpm build` from the pages the worker renders;
the dev server has none and still finds pages. A new component needs its synonyms there and nothing else.

## Storybook

Storybook (`@storybook/angular-vite`, Storybook 10) is the component **reference**: every public component, its states, accessibility notes and API, rendered from the real library. voltui.dev stays the main documentation site (guides, blocks, recipes, theme builder, localisation); Storybook complements it and is English-only.

```bash
pnpm storybook         # dev server on http://localhost:6006 (regenerates the docs pages first)
pnpm build:storybook   # static build in dist/storybook (ignored by git)
pnpm check:storybook   # every public component has a correctly titled stories file
pnpm test:storybook    # Playwright smoke tests against dist/storybook (build first)
```

- Config lives in `.storybook/` (`main.ts`, `preview.ts`, `manager.ts`) with its own `.storybook/vite.config.ts`: it never loads the docs app's `vite.config.ts`, so a Storybook build does not touch Glossa or the network. Targets are `volt:storybook` / `volt:build-storybook` in `angular.json`; `tsconfig.storybook.json` type-checks stories (`pnpm typecheck:storybook`).
- Stories import from `volt` (the public surface), never from `packages/volt/src/lib`. Styles come from `apps/web/src/styles.css`, which imports the real theme sources, so there is no Storybook theme. The toolbar's colour/style/appearance switches call `applyVoltTheme`.
- **Documentation pages are generated.** `stories/components/<name>.mdx` is written by `scripts/generate-storybook-docs.mjs` from the existing sources: `api-reference.generated.ts` (API tables), `snippets/usage.ts` (full example), `component-metadata.ts` (group), `COMPONENT_STATUS.md` (status, keyboard, focus, forms) and the prose in `stories/_docs/component-guides.mjs`. Never hand-edit the `.mdx`; `pnpm check:generated` fails on drift. Foundations pages in `stories/foundations/` are hand-written.
- Story titles are literal `Components/<Group>/<Title>` (the group and title come from the guide entry); `pnpm check:storybook` enforces it and fails when a public component has no stories.
- `args`/`argTypes`: use the signal inputs as they are. Take variant options from the generated API with `variantArgTypes()` (`stories/_helpers/api.ts`), not a second hand-typed list.
- The smoke test (`e2e/storybook/`) renders **every** story and fails on a runtime error, so a broken story breaks CI.
- Deployment: CI builds Storybook in the `storybook` job. The `deploy-storybook` job publishes `dist/storybook` to the Cloudflare Pages project `volt-ui-storybook` (custom domain `storybook.voltui.dev`) and only runs when the repository variable `STORYBOOK_DEPLOY` is `true`.

## Releases, versions and what npm serves

- `pnpm release:readiness` (read-only) says per package what a release would do and what blocks it.
  `scripts/release.mjs` tags missing GitHub Releases from npm's recorded `gitHead`/provenance, never from the commit
  that introduced a version; packages declare `dependsOn`. Owner-side npm Trusted Publishing: `RELEASING.md`.
- The docs and the MCP describe the **source**. Anything they describe that npm may not serve yet is a capability in
  `packages/shared/lib/release-capabilities.ts` (first version + probe); `pnpm stats` writes source and npm `latest` of
  the three packages to `packages/shared/lib/release-availability.generated.ts`. Put `<app-availability-note>` (or a
  Doqs `::demo[availability-*]` host block) next to such text. `pnpm check:published` installs npm's latest in an
  isolated project and proves every claim both ways (CI job `published`); what does not work there is listed in
  `packages/shared/lib/published-exceptions.ts`. Never put an unpublished version in an install command.
- Recipes compositions: `pnpm generate:compositions` writes `packages/shared/lib/compositions.generated.ts` from the
  pages (both distribution modes, components, packages); the MCP's `find_compositions` reads it.

## Important notes

- The manifest for the CLI is generated by `cli/generate-manifest.js` and written to `apps/web/public/manifest.json` (copied into the CLI package as `registry/manifest.json` when it is packed).
- The CLI copies component files from the local `packages/volt/src/lib` source; inter-component dependencies are detected automatically from source imports.
- `volt composition add` / `volt starter add` install Recipes compositions from the registry the CLI tarball carries; the transform is the canonical TypeScript (`packages/shared/lib/distribution.ts`, `consumer-source.ts`) loaded through `cli/lib/canonical.js` — never a JavaScript copy. If its output changes, bump `COMPOSITION_TRANSFORM_VERSION` (`cli/lib/composition-registry.js`). Composition provenance is the separate `.volt-compositions.json`.
- `volt add --track` writes an optional provenance record (`.volt-ui.json`) in the consumer's UI directory and `volt diff` compares a copy with the CLI's own registry, read-only. If you change `transformContent` in `cli/lib/core.js` so its output differs, bump `TRANSFORM_VERSION` (pinned by `cli/tests/diff.spec.js`). Schema and statuses: `CLI.md`.
- Do not commit the `dist/` folder.

## AI tools for consumers

The architecture is one rule: **the MCP server tells agents what Volt contains; the skills teach them
when and how to use it.** Nothing is copied from one to the other.

1. **MCP server** (`apps/web/src/server/routes/mcp.ts`, Streamable HTTP, `https://voltui.dev/api/mcp`) — the
   factual source: `list_components`, `find_components` (by intent, with `useWhen`/`notFor`/
   `related`), `get_component`, `get_usage_example` (both take `mode: package | copy`),
   `get_theme_info`, `get_project_info`, `generate_cli_command`; resources `component://<name>`,
   `theme://info`, `project://info`; prompts `generate-volt-ui-component`, `volt-ui-troubleshooting`.
   Responsibility metadata and the supported Angular range are **generated**
   (`apps/web/src/server/routes/mcp/responsibilities.generated.ts`), never hand-written there.
2. **Skills** (`cli/agent/skills/<name>/SKILL.md`, the only copy) — short, single-responsibility
   playbooks: `volt-ui` (router), `volt-ui-adoption`, `volt-ui-component-selection`, `volt-ui-forms`,
   `volt-ui-overlays`, `volt-ui-styling`, `volt-ui-distribution`. They do not carry a component API.
   Each ends with a `volt:digest` section: that is all a rules-file agent (Cursor, Windsurf, Copilot,
   Gemini CLI) receives. Add a skill only for a genuinely independent workflow; the expected set is in
   `cli/check-ai-docs-sync.js`.
3. **Installer** (`cli/agent/`, `@voltui/agent`) — `npx @voltui/agent <agent>` writes the MCP entry
   and, per agent, the skills (Claude Code `.claude/skills/`, Codex and OpenCode `.agents/skills/`) or
   a routing block (`.cursorrules`, `.windsurfrules`, `copilot-instructions.md`, `GEMINI.md`).
   `content.js` holds only executable generation (the block, the snippets); `skills.js` reads the
   skill files.
4. **Prompt reference** — `VOLT_UI_PROMPT.md`, a single file to paste into a chat LLM with no MCP.
   Its component catalog is generated from the library source.

Generated pieces — never hand-edit, `pnpm check:generated` fails on drift:

- `pnpm generate:agent-skills` → the catalog in `volt-ui-component-selection`, the catalog in
  `VOLT_UI_PROMPT.md`, `mcp/responsibilities.generated.ts`, and the `.agents/skills/volt-ui*` copies
  (for agents working in this repo).
- `pnpm generate:mcp-content` → `mcp/content.generated.ts`, the hosted `/api/mcp/setup` payload.

Responsibility data (what a component is for, where it stops) comes from one place:
`stories/_docs/component-guides.mjs` (`COMPONENT_GUIDES` + `COMPONENT_RELATIONS`) and
`COMPONENT_STATUS.md`. Edit those, not the AI files.

`pnpm check:ai-docs` compares everything an AI tool reads with the library itself — the selectors it
declares, what it exports, its peer dependencies, `COMPONENT_STATUS.md` — and fails on an unknown
element or directive, an import that does not exist, a `Ui*` name used for the package, a component
called `beta` that is `stable`, a hard-coded Angular major, a skill set that is not the expected one,
or a skill that grew past its budget.

## Agentyx harness

[Agentyx](https://www.npmjs.com/package/@agentyx/cli) (`@agentyx/cli`, dev dependency) installs generic engineering skills into
`.agents/skills/` (Codex, Kimi) and `.claude/skills/` (Claude Code), plus `context7`, `playwright` and `codebase-memory` MCP entries and a
`SessionStart` doctor hook. Configuration is `.agentyx.json`; ownership is `.agentyx.lock.json`. It manages the _coding-agent harness_ only.

- It **complements** the repo-specific tooling above (`/new-component`, `/run-plan`, the reviewers, the ripple-check and ai-docs-gate hooks,
  `specs/`). Where they overlap, this file and `specs/GUARDRAILS.md` win.
- It is unrelated to Volt's product MCP (`apps/web/src/server/routes/mcp.ts`, `cli/agent/`) and to `pnpm check:ai-docs`. Never route Volt's AI docs through it.
- `chrome-devtools` stays **disabled** in the Agentyx config. Use the `.mcp.json` entry only for tasks that need browser inspection (perf traces).
- `agentyx install` rewrites the `playwright` and `codebase-memory` entries in `.mcp.json`, `.codex/config.toml` and `.kimi-code/mcp.json`
  (dropping `--browser chromium`, and pointing at a global `codebase-memory-mcp` binary instead of `npx`). The committed versions are
  deliberately the repo's originals, so do not blindly re-run `agentyx install`: use `--dry-run` and restore those two entries afterwards.
