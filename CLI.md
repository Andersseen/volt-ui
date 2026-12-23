# Volt UI CLI

`@voltui/cli` copies Volt UI component source into your Angular project, similar to shadcn/ui.

> Volt UI is an independent Angular project and is not related to PrimeVue Volt UI.

## Philosophy

The CLI workflow is the recommended way to use Volt UI components. Copied files become code in your app. You can edit them, delete variants, add styles, or change behavior without waiting on the library package.

The npm package `@voltui/components` is mainly for themes, utilities, and advanced direct package consumption.

## Installation

```bash
npx @voltui/cli init
npx @voltui/cli add button --install
npx @voltui/cli theme add volt-sharp
```

Then import the theme in your global stylesheet, after Tailwind:

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

> **Which version you run.** This file documents the source. `--path`, `--track`, `volt diff` and a
> multi-component `add` whose components share a dependency need `@voltui/cli` 1.4.0; check `npm view @voltui/cli
version` (or `pnpm release:readiness`) before relying on them. With an older CLI, give the destination as the last
> positional argument. The facts are kept in `packages/shared/lib/release-capabilities.ts` and checked against the
> published package by `pnpm check:published`.

During local development in this repo:

```bash
node cli/bin/volt add button
```

## Commands

### init

```bash
volt init [--path=<dir>] [--base=ng-primitives|quartz]
volt init [target-dir]            # v1 form, still supported
```

Creates the target UI directory and an `index.ts` barrel.

`init` is safe to run again, and in an existing project: a missing directory is created, a missing
`index.ts` gets the initial barrel, and an existing `index.ts` is left exactly as it is — comments,
imports, custom exports and formatting included. No other file is touched.

`init` and `add` also read your stylesheets. When Tailwind is missing (`init`) or no stylesheet that
loads Tailwind reaches a Volt theme (both commands), they print the command and the exact `@import`
line to add. It is a notice: your stylesheet is not edited and the exit status does not change. A
theme from the package, a copied one, or your own `--color-primary` token all count.

Default target:

```text
./src/app/ui
```

Example:

```bash
volt init --path=./src/app/shared/ui
```

### add

```bash
volt add <component>... [--path=<dir>] [--base=<base>] [--install] [--dry-run] [--force] [--track]
volt add <component>... [target-dir]    # v1 form, still supported
```

Examples:

```bash
volt add button
volt add button card input
volt add card --path=./src/app/shared/ui
volt add card --path ./src/app/shared/ui
volt add dialog --path=./src/app/shared/ui --dry-run
volt add button --install
volt add button --force
volt add button card --track
```

Flags:

| Flag            | Description                                                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `--path=<dir>`  | Destination directory, resolved against the current directory. Also `--path <dir>`. Every other argument is then a component name. |
| `target-dir`    | The v1 positional destination: a trailing argument that is not a component. Kept for compatibility; prefer `--path`.               |
| `--base=<base>` | `ng-primitives` (default) or `quartz` (experimental). Recorded in `volt.json`.                                                     |
| `--install`     | Installs the npm packages the copied files import, once, in the resolved project (see below).                                      |
| `--dry-run`     | Prints the project, the plan and the dependency check without creating directories, writing files or `volt.json`, or installing.   |
| `--force`       | Allows replacing planned component and shared files that differ from the Volt UI source. Never touches other files.                |
| `--track`       | Also records what was copied in `<dir>/.volt-ui.json`, so `volt diff` can tell your edits from changes in a newer reference.       |

#### Choosing the destination

Without a destination, components go to `src/app/ui` of the **nearest `package.json` above the
current directory** — running the CLI from `src/app` no longer creates `src/app/src/app/ui`. A
destination you give (`--path` or positional) is resolved against the current directory.

The v1 positional form keeps working: `volt add button custom-ui` copies into `./custom-ui`. Because
a bare name could also be a mistyped component, the CLI then says how it read the argument and
suggests `--path=custom-ui` (and the component it may have meant, for `volt add button dialg`).
Arguments after the target directory are an error instead of being ignored. With `--path`, every
positional argument must be a component, so a typo fails before anything is written.

#### Arguments are validated

Each command accepts only its own flags. An unknown flag (`--forse`, with a suggestion), a value
flag without a value (`--path`, `--path=`), a value on a boolean flag (`--force=yes`), the same
value flag repeated with different values, extra arguments (`volt list x`, `volt init a b`) and an
unknown command all stop with an error and exit status 1. `volt`, `volt help`, `--help` and `-h`
print the usage.

#### Project, workspace and package manager

The project is resolved from the destination, not assumed to be the current directory:

| What            | How it is found                                                                                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package         | The nearest directory with a `package.json` at or above the destination. `volt.json` lives there; `--install` adds there.                                                           |
| Workspace       | A pnpm (`pnpm-workspace.yaml`), npm, Yarn or Bun (`workspaces` in `package.json`) root that lists that package.                                                                     |
| Package manager | The `packageManager` field (package, then workspace root), else the lockfile: `pnpm-lock.yaml`, `yarn.lock`, `package-lock.json` / `npm-shrinkwrap.json`, `bun.lock` / `bun.lockb`. |

Run from a workspace root with no destination, the CLI does not guess which application you mean:
it lists the workspace's applications and asks for `--path` (e.g.
`--path=apps/admin/src/app/ui`). Lockfiles of two different managers in one directory with no
`packageManager` field are ambiguous too: `--install` refuses (copying without it is fine). The CLI
never installs into the Volt UI repository itself.

#### Runtime dependencies

A copy needs only the npm packages its files import — Card needs `clsx` and `tailwind-merge`,
Button also `class-variance-authority` and `ng-primitives`, a Quartz copy never `ng-primitives`.
The ranges come from `@voltui/components`' own `package.json` and travel in the CLI's registry
together with the versions this release was tested with; the CLI holds no list of its own. After
`volt add`, the CLI prints each package's state:

| State     | Meaning                                                                                       |
| --------- | --------------------------------------------------------------------------------------------- |
| `keep`    | Declared and installed inside the range: left exactly as it is.                               |
| `add`     | Missing: added with the library's range (`clsx@^2.0.0`).                                      |
| `declare` | Installed only as another package's dependency: declared, at the range, without upgrading it. |
| `install` | Declared with a compatible range but not installed yet: a plain `install` fetches it.         |
| `problem` | Installed or declared outside the range, or Angular missing: reported, never changed.         |

`--install` follows that table: it runs **one** command in the resolved package (`pnpm add …`,
`yarn add …`, `bun add …`; for npm workspaces `npm install … --workspace <pkg>` from the root), only
for `add`/`declare`/`install` entries, then checks that every package now resolves inside its
range. It never upgrades Angular — a missing `@angular/cdk` or `@angular/router`, imported by the copy or a
peer of what it imports, is added at the installed core's version — and never rewrites unrelated dependencies. Anything that would make the
install unsafe (an incompatible version, no Angular, an ambiguous manager, no `package.json`) stops
the command **before the first file is written**. Without `--install`, the CLI prints the exact
command to run.

#### One operation, validated before anything is written

`volt add tooltip sidebar` is planned as a single operation: the requested components, their
transitive dependencies (Sidebar needs Tooltip and Theme) and the shared helpers they import
(`utils.ts`, `form-control-state.ts`, …) are collected once, deduplicated, and every target file is
compared with what is already on disk:

| On disk                         | Plan                                                                  |
| ------------------------------- | --------------------------------------------------------------------- |
| missing                         | `create`                                                              |
| identical to the Volt UI source | `reuse` — left untouched (line-ending differences count as identical) |
| different (you edited it)       | `conflict` — the command stops; with `--force`, `replace`             |

So the order of names does not matter (`add tooltip sidebar` and `add sidebar tooltip` give the same
files), re-adding an untouched component is a no-op, and an edited component or shared helper is
never overwritten silently.

If anything in the plan is a conflict, an unknown component, a missing source file or a component
the selected base does not support, the command fails **before the first write**: no file is created
or changed and `index.ts` stays as it was. The error names each conflicting path and the two ways
out (keep your edits and use another target-dir, or review the difference and re-run with `--force`).

If a write itself fails (permissions, a full disk), the CLI restores the files it replaced, removes
the files and empty directories it created, and leaves everything else alone. This is not a
crash-proof transaction: a killed process can still leave a partial copy, and the error says so if
the restore itself fails.

The barrel only grows: missing `export * from './<component>';` lines are appended, a component the
barrel already exports (in any quote style, or through a curated `export { … } from`) is not added
again, and nothing already in the file is rewritten.

`--dry-run` prints that same plan — requested components, dependencies, shared files, each file's
`create` / `reuse` / `replace` / `conflict`, and the exports the barrel would gain — and exits with
status 1 when the real command would stop on a conflict.

With `--install`, packages are installed once, after every file has been written. If the package
manager fails — or reports success while a package still does not resolve inside its range — the
copied files stay in place, the CLI exits with status 1 and prints the command to run by hand.

### diff

```bash
volt diff <component>... [--path=<dir>] [--base=<base>] [--json]
```

Compares the components you copied — and the shared helpers they import — with the source shipped
**inside the `@voltui/cli` you are running**. It is not "the latest version on npm": to compare with
a given release, run that release (`npx @voltui/cli@1.5.0 diff button`). The comparison is
read-only: it never writes, renames, deletes or touches a file, never applies a patch, works offline
and does not need Git.

```bash
volt diff button --path src/app/ui
volt diff button dialog --path src/app/ui --json
```

Each file gets a status. With a provenance record (see `--track` below) the recorded hash tells
which side changed:

| Status              | Meaning                                                                        |
| ------------------- | ------------------------------------------------------------------------------ |
| `unchanged`         | Your copy and the reference both match what was copied.                        |
| `reference-changed` | Your copy is untouched; the reference changed since you copied it.             |
| `local-changed`     | You edited the file; the reference did not change.                             |
| `matches-reference` | Your copy already equals the reference.                                        |
| `both-changed`      | Both changed since the copy. Review by hand — this is not a proven conflict.   |
| `missing`           | The reference has a file your copy does not (for example, a newly added file). |
| `reference-removed` | A tracked file the reference no longer ships.                                  |
| `unknown-origin`    | Differs, and no recorded baseline says which side changed (untracked copies).  |

Without a record every copy can still be compared; differences are then `unknown-origin` and the
report says the origin is unknown. Only a hash is recorded, never the original text, so `volt diff`
never claims a three-way merge: the unified diff reads **local → reference**, and you move the parts
you want into your copy by hand, then run your tests. `volt add --force` replaces your file with the
reference and is not the way to keep customisations.

Exit status: `0` no differences, `1` differences found, `2` invalid input, an untrusted
`.volt-ui.json` or another error. With `--json`, stdout holds only JSON (the report, or
`{ "schemaVersion": 1, "error": { "code", "message" } }`) and diagnostics go to stderr. The report
(`schemaVersion` 1) contains `referenceVersion` (the components version in the CLI), `reference`
(`cli`, `registry`, `transform`, `base`), `component` (when one was named), `components`,
`dependencies` (not compared — diff them separately), `target`, `provenance.status`
(`tracked` | `partial` | `untracked`), `differences`, `summary` and `files[]` with `path`, `kind`
(`component` | `shared`), `owners`, `status`, `different`, `baseline` (hash and the versions that
copied it, or `null`), `local.sha256`, `reference.sha256`, `stats`, `notes` and `diff`.

It reads only those files and `.volt-ui.json`, and refuses (exit 2) a file or record whose real path
— symbolic links included — leaves the target directory.

#### Generated ids in copied components

Copied components generate `ui-*` ids (`ui-input-1`); `@voltui/components` generates `volt-*`. A project can use both
without duplicate ids. Copies made by an earlier CLI keep `volt-*`: copy them again (`volt diff` shows the change) if the
same application also uses the package. Ids you pass yourself, CSS custom properties and theme names are not rewritten.

#### Licence of copied code

Volt UI's source is MIT licensed and the CLI tarball carries that `LICENSE`. Copy-and-own code stays under it: keep the
notice with substantial copies. It does not cover the dependencies you install (Angular, ng-primitives, Quartz Headless,
Tailwind and the rest), which have their own licences.

#### Provenance record (`.volt-ui.json`)

Optional. `volt add --track` creates it in the target directory; once it exists, later `volt add`
runs keep it up to date with or without `--track`. Delete it and nothing breaks — the copied code
never reads it; you only lose the baseline.

```json
{
  "schemaVersion": 1,
  "base": "ng-primitives",
  "files": {
    "button/button.ts": {
      "sha256": "4721dca0…",
      "owners": ["button"],
      "source": { "cli": "1.4.0", "registry": "1.4.1", "transform": 1 }
    },
    "utils.ts": {
      "sha256": "…",
      "owners": ["button", "card"],
      "source": { "cli": "1.4.0", "registry": "1.4.1", "transform": 1 }
    }
  }
}
```

- `sha256` is the hash of the copied bytes (line endings normalised to LF, so a CRLF checkout is not
  an edit). `transform` is the version of the `Volt*` → `Ui*` copy transform.
- A shared helper appears once, with every component that imports it as an owner.
- It holds relative paths inside the target directory only — no source text, absolute paths,
  credentials or anything else from your project.
- Only files the operation copied or found identical are recorded; an edited file makes `add` stop,
  so a local edit never becomes a baseline. `--force` re-copies the reference and records it.
- `--dry-run` never creates or changes it. The record is written last, inside the same rollback as
  the copied files.
- A record that is not valid JSON, has an unknown `schemaVersion`, unknown fields or a path outside
  the directory makes `add` and `diff` stop before doing anything. Fix it or move it away.

#### Keeping a customised copy up to date

1. `volt add button --track` and customise `src/app/ui/button/` as you like.
2. When a new Volt release has a fix you want, run that release's CLI:
   `npx @voltui/cli@<version> diff button`.
3. Read the `reference-changed` / `both-changed` hunks and apply what you need by hand.
4. Run your tests. Then, if you want the new reference as your baseline, the next `volt add` of an
   identical file records it; otherwise the record keeps the original baseline.

#### Upgrading a project copied by an earlier CLI

A newer CLI never rewrites your copies on its own, and a newer component can need a newer shared helper
(`volt-ids.ts` after 1.4.0, for example). `volt add` then stops before writing anything:

1. Run the read-only `volt diff <component>... --path=<dir>` it names.
2. A file listed as _not edited since @voltui/cli X copied it_ (known only for projects with `.volt-ui.json`) holds no
   change of yours: `--force` is safe for it. `--force` replaces **every** conflicting file of that command, so use it
   only when all of them are unedited; otherwise move the hunks by hand.
3. Build and test. Older copies keep working beside newer ones; files that are not part of the command are not touched.

Without a record the CLI cannot tell your edits from a newer source and assumes nothing. The copy transform is
version 3 since the `ui-*` id change: `volt diff` notes when a difference may come from it. `pnpm check:upgrade` in this
repository proves these cases from the published CLI to the source.

### composition

Installs the Recipes compositions — every block, layout and pattern on
[recipes.voltui.dev](https://recipes.voltui.dev) — from a registry shipped **inside** the CLI. Discovery
and installation need no network, no Git checkout and no connection to the Recipes site; only an
explicit `--install` runs your package manager. Available from `@voltui/cli` 1.4.0.

```bash
npx @voltui/cli composition list [--kind=blocks|layouts|patterns|starters] [--group=<g>] [--search=<words>] [--component=<name>] [--base=<base>] [--json]
npx @voltui/cli composition info <id>... [--json]
npx @voltui/cli composition add <id>... [--mode=package|copy] [--base=ng-primitives|quartz] [--path=<dir>] [--ui=<dir>] [--dry-run] [--install] [--force] [--track] [--json]
npx @voltui/cli composition diff <id>... [--path=<dir>] [--mode=package|copy] [--base=<base>] [--ui=<dir>] [--json]
```

**Ids are the stable catalog ids**: `blocks/hero`, `layouts/admin-dashboard`, `recipes/settings-form`
(patterns keep their historical `recipes/` id although their pages live under `/patterns/`). A unique
slug alone is accepted (`settings-form`). An unknown id fails with suggestions; it is never read as a
destination (use `--path` for that).

**Destinations.** `--path` is the folder that receives one sub-folder per composition (`<path>/<folder>/`;
default `src/app` of the package the command runs in). `--ui` is the folder of copied components
(CLI-copy mode; default `src/app/ui`). Both are resolved against the current directory, must resolve —
symbolic links included — inside the **same** package, and are never guessed across workspace
applications (a workspace root without `--path` is refused, as for `volt add`). Imports are computed
from each file's real destination to the real UI folder, e.g. `--path=src/app/features
--ui=src/shared/ui` gives `from '../../../shared/ui/button'`.

**Mode.** `--mode=package` writes the source as shown on the page (`@voltui/components`, `Volt*`);
`--mode=copy` writes the CLI-copy form (`Ui*`, `ui-*`, imports from the UI folder) and copies the
components it needs, with their dependencies and shared helpers, once. Without `--mode` the CLI uses
what `.volt-compositions.json` records for those ids, else the project: `@voltui/components` declared
and no copied components → package; copied components and no declaration → copy. Anything else stops
and asks for `--mode`.

**First use.** After writing (and in a `--dry-run`), `add` prints what the project still lacks to show the
composition with its styles: Tailwind CSS v4 (the packages, `.postcssrc.json`, the `@import`) and a Volt
theme (`@voltui/components/themes.css` in package mode, a copied one in copy mode). It never edits your
stylesheet and never changes the exit status. It ends with the `import` and the tag to put on a page;
`--json` has the same under `usage`.

**Backend** (`--base`, independent of `--mode`). `ng-primitives` is the default and installs every
composition. `--base=quartz` installs with the experimental Quartz backend — package mode imports
`@voltui/components/quartz` and the plan adds `@quartz-headless/core` and `@quartz-headless/primitives`;
copy mode copies the Quartz components into the UI folder. Without `--base` the CLI uses what
`.volt-compositions.json` records for those ids, else `volt.json`'s base (copy mode), else
`ng-primitives`. A composition supports Quartz only when its whole closure does (its components, nested
compositions and imported names; `cli/lib/backend-support.js`); `composition list --base=quartz` filters
by it and `composition info` lists the backends and what blocks the others. Every composition in
today's registry (63 of 63) and both starters support Quartz, and since Plan 12 so does every component family (45
of 45: `volt add <family> --base=quartz` is accepted for all of them). Should a future composition reach a family
Quartz does not implement (the message below is illustrative, `toast` now has a Quartz version), the combination is refused **before anything is written**, naming the
blocking component, for example:

```text
❌ blocks/notifications does not support the quartz backend: toast (imports ng-primitives/toast).
   63 compositions and 2 starters support quartz: volt composition list --base=quartz. Nothing was written.
```

Engines are never mixed: a UI folder that holds the other engine's copies, or a `volt.json` recording the
other base, stops the plan. An explicit `--base` in copy mode is recorded in `volt.json` (as with
`volt add`). Re-adding a recorded composition with the other backend is refused — installed sources are
never rewritten to switch engines; install into another `--path` instead.

**One plan, validated first.** Every requested composition (a starter expands into the compositions it
imports), every component, shared helper, barrel change, dependency and record is planned before the
first write. Composition files: missing → create, identical → reuse, different → **conflict** (nothing
is written) or replace with `--force`. Components the composition needs, in CLI-copy mode:

| Component in `--ui`                    | What happens                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------- |
| missing                                | copied, with its dependencies                                                               |
| identical to this CLI's source         | reused                                                                                      |
| every file present, some edited        | **kept as is**; the names the composition imports must still be exported, or the plan stops |
| some files missing, the rest untouched | the missing files are copied                                                                |
| files missing next to edited ones      | the plan stops: restore it first (`volt add <name> --dry-run`)                              |

`--force` never touches a customised component: it only replaces composition files that differ. The
CLI checks exports, not behaviour — build and test after adding. The same journal as `volt add` writes
the plan: a failed write rolls back this operation's writes; a file edited between planning and writing
is not overwritten. Not crash-proof (see "Safety Notes").

**Dependencies** are read from the files written: the composition's own imports (e.g. `lumen-icons`),
and in CLI-copy mode the copied components' imports; in package mode `@voltui/components` itself (the
range a composition needs, from the release capabilities). Installed versions in range are kept,
Angular is never installed or upgraded, and `--install` runs **one** install with the detected package
manager (npm, pnpm, Yarn, Bun). If the package manager fails after the files were written, the files
stay, the command says so and prints the manual command; lockfiles and `node_modules` are whatever the
package manager left — the CLI promises no rollback of them.

**`--track`** records each installed composition in `<path>/.volt-compositions.json` (schema below);
components are recorded in `<ui>/.volt-ui.json` as with `volt add --track`. A dry run never creates or
changes either record, and a kept (customised) component file is never recorded as the reference.

**`diff`** compares installed composition files with this CLI's source, read-only, offline, with the
statuses of `volt diff` (`unchanged`, `reference-changed`, `local-changed`, `matches-reference`,
`both-changed`, `missing`, `reference-removed`, `unknown-origin`). The reference is produced in the
recorded mode and UI folder; an untracked composition needs `--mode` (and `--ui` for copy mode), and a
flag that contradicts the record is an error. The reference uses the recorded backend: a Quartz install
is never compared with the ng-primitives source. Exit 0 no differences, 1 differences, 2 invalid input or
error. Components are compared with `volt diff <component>`. Nothing is merged, updated or deleted.

#### Composition record (`.volt-compositions.json`)

A separate, bounded record: `.volt-ui.json` rejects unknown fields, so extending it would make every
earlier CLI refuse a project that used compositions.

```json
{
  "schemaVersion": 1,
  "compositions": {
    "recipes/settings-form": {
      "folder": "settings-form",
      "mode": "copy",
      "ui": "ui",
      "backend": "quartz",
      "source": { "cli": "1.4.0", "transform": 1 },
      "files": { "settings-form.ts": { "sha256": "…" } }
    }
  }
}
```

`ui` is the path from the record's folder to the UI folder (copy mode only, `null` in package mode);
`backend` is present only for a non-default backend (absent = `ng-primitives`). No absolute path or
source text is stored. Deleting the file only loses the baseline.

### starter

Two application starters assembled from the compositions — `admin` (responsive sidebar shell, theme
and account menus, an overview with loading/empty/error states and an invite dialog, the invoices data
table, the settings form) and `website` (navigation, hero, logos, features, pricing, FAQ, sign-up,
footer):

```bash
npx @voltui/cli starter list | info <name> | add <name>... | diff <name>...   # same flags as composition
npx @voltui/cli starter add admin --mode=package --dry-run
```

A starter writes its own folder (`admin-starter/`, `website-starter/`) next to the compositions it
imports. It **never** edits your routes, `app.config.ts`, bootstrap files, global styles, services or
authentication; it prints what to connect. Integration is explicit:

```ts
// app.routes.ts
export const routes: Routes = [
  { path: 'admin', children: ADMIN_STARTER_ROUTES }, // guards go on this parent route
  ...WEBSITE_STARTER_ROUTES,
];
// app.config.ts: provideAdminStarterTheme() (or provideWebsiteStarterTheme())
// styles.css: @import '@voltui/components/themes/all.css' (runtime switching), then any Theme Studio export
```

A Theme Studio export works through the starter's theme entry point:
`provideAdminStarterTheme({ color: voltCustomColor('acme'), style: 'soft' })` after importing `acme.css`.

Both starters support the experimental Quartz backend in both modes:
`npx @voltui/cli starter add admin --mode=copy --base=quartz`. The routes, theme providers and styles
are the same; in package mode the starter's files import `@voltui/components/quartz`, so import every Volt
symbol of that application from there (see `docs/headless-backends.md`).

### theme

```bash
volt theme list [--json]
volt theme info <theme> [--json]
volt theme add <theme>... [--path=<dir>] [--dry-run] [--force] [--track] [--json]
volt theme diff <theme>... [--path=<dir>] [--json]      # 0 same, 1 differs, 2 error
```

Copies the theme CSS into your project, so a copy-only application does not need `@voltui/components`.
Available from `@voltui/cli` 1.5.0.

A theme is a preset `<color>-<style>` (25 of them), `all` (every palette and style, for runtime
switching and `voltTheme` scopes) or `tokens` (the token contract without page colours or
scrollbars). The files are the package's own theme sources plus its `LICENSE`; the only change is
that `tokens.css` drops the package's `@source` for the compiled bundle. Tailwind finds your copied
components through its own source detection.

- Default destination: `src/styles/volt` in the nearest package; `--path` overrides it.
- Identical files are reused. A file you changed stops the whole command, with nothing written,
  unless you pass `--force`. A failed write is rolled back.
- `--track` writes `.volt-ui.json` in the theme folder (`"base": "theme"`), so `volt theme diff` can
  tell your edits from changes in a newer CLI. A theme folder and a components folder are separate.
- Your stylesheet is never edited. The command prints the `@import` to add after
  `@import 'tailwindcss'`.

**Migrating from the package theme:** run `volt theme add <preset>`, then replace
`@import '@voltui/components/themes…'` with the printed line. Keep exactly one theme entry point.
If you still use packaged components, also keep Tailwind scanning them:
`@source '<path>/node_modules/@voltui/components/fesm2022';`. Nothing is uninstalled for you; once
no file imports the package, remove it yourself. Theme Studio exports are imported after either
kind of theme, unchanged.

### list

```bash
volt list [--status=stable|beta|experimental] [--base=quartz] [--json]
```

Prints the components in the CLI's registry, grouped as in the documentation, with their status
(from `COMPONENT_STATUS.md`) and what each is for.

## How Copying Works

When you run `volt add button`:

1. Source files are read from the registry packed into `@voltui/cli` (in this repository:
   `packages/volt/src/lib/components/button/`).
2. Selectors are transformed from `volt-*` to `ui-*`.
3. Class and identifier names are transformed from `Volt*` / `volt*` to `Ui*` / `ui*`.
4. Local component dependencies from the manifest are copied too.
5. The target `index.ts` barrel is updated.
6. Identical files are reused; edited files are protected unless you pass `--force`.

The CLI reports unknown components clearly. Run `volt list` if a component name fails.

## Styles

Copied components are styled with Tailwind CSS v4 utilities and Volt's semantic tokens. Either copy
the theme too (`volt theme add`, see [theme](#theme), CLI 1.5.0+) or import it from the package
(`npm install @voltui/components @angular/cdk@<your Angular major>` for its CSS, even if you import no TypeScript from it):

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

## Usage In Your App

```ts
import { Component } from '@angular/core';
import { UiButton } from './ui/button';

@Component({
  selector: 'app-my-component',
  imports: [UiButton],
  template: `<ui-button variant="solid">Click me</ui-button>`,
})
export class MyComponent {}
```

## Available Components

See [COMPONENT_STATUS.md](./COMPONENT_STATUS.md) for the current component list and maturity status.

## Safety Notes

- Copied components are yours to maintain.
- Re-running `volt add` over an untouched component changes nothing; over an edited one it requires `--force` — review `volt diff` before doing that.
- `volt diff` is read-only and compares with the CLI version you run, not with npm's latest.
- Re-running `volt init` never replaces your `index.ts`.
- Prefer `--dry-run` when adding beta or dependency-heavy components.
- Regenerate the manifest with `pnpm manifest` after changing component source in this repo.
- `volt composition add` / `volt starter add` never replace a customised component and never edit your
  routes, configuration or styles. Run them with `--dry-run` first.
- Rollback covers this command's own writes; it is not crash-proof (a killed process or a full disk
  during the restore can leave a partial state, which the error names), and it does not undo what a
  package manager did during `--install`.
- In this repository, regenerate the composition registry with `pnpm generate:compositions` after
  changing a Recipes composition or starter; `pnpm pack:cli` refuses a stale one.
