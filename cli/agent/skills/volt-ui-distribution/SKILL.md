---
name: volt-ui-distribution
description: >
  Install, use and update Volt UI correctly in either distribution mode: the @voltui/components
  package (Volt* classes, volt-* selectors) or copy-and-own via @voltui/cli (Ui* classes, ui-*
  selectors under ./ui), on ng-primitives or Quartz. Use to detect the project's mode and backend, add components or Recipes compositions and
  starters (volt composition / volt starter), compare a customised copy with a newer CLI (volt diff),
  fix wrong imports or prefixes, or set up the agent.
---

# Package vs copy-and-own

Both modes are first-class; never mix them by accident.

## Detect the mode first

| Evidence                                                                             | Mode    |
| ------------------------------------------------------------------------------------ | ------- |
| `@voltui/components` in `package.json`; `import { VoltX } from '@voltui/components'` | package |
| a `src/app/ui/` folder (or the CLI's configured dir); `import { UiX } from './ui/x'` | copy    |

If unclear, ask — do not guess, and never add the other mode's folder or imports.

## What changes between modes

| Context | Selector                                  | Class     | Import                 |
| ------- | ----------------------------------------- | --------- | ---------------------- |
| package | `volt-*` / `[voltXxx]`                    | `VoltXxx` | `'@voltui/components'` |
| copy    | `ui-*` / `[uiXxx]` (the CLI renames them) | `UiXxx`   | `'./ui/<component>'`   |

`'volt'` is only a monorepo alias; it never exists in a consumer project. Pass the project's mode
(`"package" | "copy"`) to `get_component` / `get_usage_example` for matching selectors and imports.

## Package mode

```bash
npm install @voltui/components @angular/cdk@<your Angular major>
```

Peer dependencies (`@angular/core`, `common`, `forms`, `router`, `cdk`) are declared by the package; install `@angular/cdk` yourself at the same major as `@angular/core`. Import the theme CSS and, optionally,
`provideVoltTheme` (see `volt-ui-styling`). Updating is a version bump; read the changelog's
migration notes for a major.

```css
@import 'tailwindcss'; /* the full import: it includes preflight */
@import '@voltui/components/themes.css';
```

Components are styled on Tailwind's preflight: `theme.css` + `utilities.css` alone leave native
controls unstyled.

## Copy mode

```bash
npx @voltui/cli init                          # scaffold src/app/ui of the nearest package.json
npx @voltui/cli list                          # what exists, with status
npx @voltui/cli add button card               # copies source; component dependencies come along
npx @voltui/cli add dialog --path=./src/app/shared/ui --dry-run
npx @voltui/cli add card --install            # also installs what the copied files import
npx @voltui/cli add button --track            # also records hashes in src/app/ui/.volt-ui.json
npx @voltui/cli@<version> diff button         # read-only: local copy → that CLI's source
```

Name a destination with `--path=<dir>` (the positional `target-dir` still works but can be mistaken
for a component name; it is the only form a CLI older than 1.4.0 understands — see below). Without one, the CLI uses `src/app/ui` of the nearest
`package.json`, also from a subfolder; in a workspace root it asks which app (`--path`). Unknown
flags and extra arguments are errors — read the message, do not retry blindly.

**Theme CSS for copies:** `npx @voltui/cli theme add <color>-<style>` (or `all`), from CLI 1.5.0 if
published; older CLIs need `@voltui/components` for its stylesheet. One theme entry point only.

The CLI copies the library source renamed to `ui-`; you own the result. A later `add` reuses untouched files and refuses to overwrite edited ones
unless you pass `--force` — review `volt diff` first. Dependencies are per component: `volt add` prints
exactly which packages the copied files need (with ranges); `--install` installs those once in the
right package, keeps compatible versions and never upgrades Angular. Do not install a fixed list.

## Headless backend: ng-primitives or Quartz

A separate choice from the mode. ng-primitives is the default; Quartz is opt-in and **experimental** (the engine, not the component API) for every family,
composition and starter, with the same selectors, inputs, classes and themes. Keep what the project
has; ask when new. Quartz projects have `"base": "quartz"` in `volt.json` or import
`@voltui/components/quartz`.

- Package: add `@quartz-headless/core` and `@quartz-headless/primitives`; import every Volt symbol
  from `@voltui/components/quartz`, never from both entry points.
- Copy: `npx @voltui/cli init --base=quartz` records it; `add` and `composition add` follow it.
- Pass `backend: "quartz"` to the MCP tools: a few inputs differ, and the answers list them.

## Compositions and starters

Before hand-building a page section, app shell, workflow or a whole admin or marketing app, call
`find_compositions` (blocks, layouts, patterns, starters). They are source you own, not exports.

1. With the CLI version `install.cli.capability.since` names: `npx @voltui/cli composition add <id>
--mode=<package|copy> --dry-run` (or `starter add admin`), read the plan, run it without
   `--dry-run`. `--path`/`--ui` pick other folders; `--track` enables `volt composition diff <id>`.
   `generate_composition_command` builds the command for a given `cliVersion`.
2. Older CLI: `install.cli.fallback` — files into `src/app/<folder>/`, then `npx @voltui/cli add`.
3. Customised components are kept, never replaced. If the plan stops (removed export, incomplete
   copy, the other engine's folder), fix that; do not `--force` (it only replaces composition files).
4. Read what was written, connect the `fake*` function or data source it names to your service, and
   add routes and theme providers yourself: the CLI never edits `app.routes.ts`, `app.config.ts` or
   styles. Build and test.

## Source vs published

voltui.dev and the MCP describe the **source**; npm can be behind it, even at the same version. `get_project_info` lists every capability that is not published. With an older CLI,
use the positional destination instead of `--path` and skip `--track` / `volt diff`. Never pin or
recommend an unpublished version.

## Updating a customised copy

`volt diff <name> [--path=<dir>] [--json]` compares the copy (and its shared helpers) with the source
inside the CLI version that runs — not npm's latest — offline, and never changes a file. Exit 0 same,
1 different, 2 error. With a `--track` record it says per file whether the copy (`local-changed`),
the reference (`reference-changed`) or both changed; without one, `unknown-origin`. Move the hunks
you want by hand and run the tests; never `--force` over edits you want to keep, and never edit or
create `.volt-ui.json` by hand.

`npx @voltui/agent <agent>` writes the MCP entry and these skills (a routing block for rules-file
agents); `doctor` checks them, `--uninstall <agent>` removes them.

## Do not

Write `volt-*` selectors in a copy project or `ui-*` in a package one, import from `'volt'` or from a
path inside `node_modules/@voltui/components`, add `ng-primitives` imports to application code, or
replace `@import 'tailwindcss'` with `theme.css` + `utilities.css` (that drops preflight).

<!-- volt:digest:start -->

- Detect the mode first: `@voltui/components` (package: `Volt*`, `volt-*`) or a copied `ui/` folder (copy: `Ui*`, `ui-*`). Never mix them; `'volt'` is not importable in a consumer.
- Docs and MCP describe the source; check `get_project_info` (`publishedOnNpm`, unreleased capabilities) and pass the installed versions. Never recommend an unpublished version.
- Page sections, app shells, workflows and whole apps: `find_compositions` first; install with `volt composition add <id> --dry-run` / `volt starter add <name>` when the CLI has it (else its manual fallback), keep customised components, then connect your data, routes and theme yourself.
- Copy mode: `npx @voltui/cli add <name> [--path=<dir>] [--install] [--track]` (installs only what the copy imports); package mode: `npm install @voltui/components @angular/cdk@<your Angular major>`. Backend: ng-primitives by default; Quartz is opt-in (`--base=quartz`, or `@voltui/components/quartz` plus `@quartz-headless/core` and `primitives`); never mix engines.
- Before updating an edited copy: `npx @voltui/cli@<version> diff <name>` (read-only, local → that CLI's source); apply hunks by hand, never `--force` over edits.
- CSS: the full `@import 'tailwindcss'` (with preflight, which Volt is styled on), then one theme: `@voltui/components/themes.css`, or in copy mode the files `volt theme add` wrote (CLI 1.5.0+).
- Pass the project's mode (`package` | `copy`) to the MCP tools to get matching selectors and imports.

<!-- volt:digest:end -->
