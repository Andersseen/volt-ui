# Plan 17 — First-class dual backend, true copy-and-own, efficient CI

**Entry:** `899fe8b` (`main`, merge of #294), verified equal to `origin/main` on 2026-12-04.
**Branch:** `feat/first-class-dual-backend-copy-ownership`.
**Status:** **partially executed.** The milestone's definition of done is **not** met; the table below says what is
done, what is partial and what has not started. Nothing was published or deployed.

## State by workstream

> **Continued in Plan 18** (`18-dual-backend-production-parity.md`). The rows below are as this plan left them; the
> column "After Plan 18" in the list that follows says what Plan 18 closed.
>
> - A1 positioning, A5 live demos, A3 per-backend API tables: **done**. A7 localisation: done for workstream A; the
>   Glossa credential was rejected again later, so one Recipes sentence is still missing.
> - B visual parity: **done** (44 of 45 families, three browsers, 22 recorded differences).
> - C behaviour: **done** (exception audit enforced, real-browser dialog evidence); three missing adapters open.
> - D Quartz stability: reassessed, still **experimental**, six criteria left.
> - A6 Theme Studio export: **done**; Recipes previews on Quartz: still not started.
> - F CI: parity job reuses the docs build; library build reuse evaluated and declined; no new measurement.
> - G metadata: **done** (`generate_cli_command` theme actions). H consumer matrix: unchanged, still partial.

| Workstream                  | State       | Delivered                                                                                        | Missing                                                                                                              |
| --------------------------- | ----------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| A1 positioning              | not started |                                                                                                  | Homepage copy and numbers (needs new Glossa keys)                                                                    |
| A2 selector                 | done        | Backend and distribution, persisted, `?backend=`/`?mode=`, applied after hydration               |                                                                                                                      |
| A3 component pages          | partial     | Install command, import path, usage example and source follow the selection                      | Per-backend API tables, limitations, headless docs links, availability notes                                         |
| A4 source viewer            | done        | Library files or the CLI's own copy closure per backend, per file and whole-set copy             | Downloadable archive                                                                                                 |
| A5 live demos               | not started | The preview is labelled `ng-primitives` when Quartz is selected                                  | Real Quartz demo hosts                                                                                               |
| A6 Recipes and Theme Studio | partial     | Recipes install panels share the selection                                                       | Theme Studio export guidance; Recipes previews                                                                       |
| A7 localisation             | blocked     | Only existing keys were used                                                                     | Glossa rejected the configured credential (HTTP 401)                                                                 |
| B visual parity             | not started |                                                                                                  | Inventory, screenshots, theme matrix                                                                                 |
| C behaviour                 | partial     | Controlled dialog reopening fixed in both engines, shared tests                                  | Exception audit, the other families, real-browser dialog evidence                                                    |
| D Quartz stability          | assessed    | Stays **experimental** (below)                                                                   |                                                                                                                      |
| E local themes              | mostly done | `volt theme list/info/add/diff`, provenance, conflicts, Tailwind equivalence for 27 themes       | Theme Studio export in a real consumer, mixed app, upgrade from the published CLI with themes, composition CLI hints |
| F CI                        | partial     | Responsibility scopes, fail-closed gate, Contract Evidence manual only, documented profiles      | Artifact reuse, cache measurement, per-app deploy selection; impact-based `main` (kept full on purpose)              |
| G metadata                  | partial     | `cli.theme` capability, MCP theme info, two skills                                               | MCP backend/distribution answers for theme commands in `generate_cli_command`                                        |
| H consumers                 | partial     | Copy-only starters (no components package, local theme) with both backends, in both harness runs | The full matrix of the request (six configurations × Angular 21.2/22 × three engines)                                |
| I website evidence          | partial     | Selector and source in three engines, 40 pages, 360 px in en/uk                                  | Recipes and Storybook interaction evidence for the new experience, bundle-size measurement                           |

## Decisions

- **Dialog.** The root refreshes its view right after writing `open = false`, so the parent's binding records it before
  `closed` fires; a handler writing `true` then reopens. A boolean cannot express the same request made inside
  `(openChange)`: `reopen()` covers it.
- **Theme commands.** `volt theme …`, default `src/styles/volt`. Reuses `applyPlan` and `.volt-ui.json` with
  `base: "theme"`. The only transform removes the package `@source`. No path is written into managed files.
- **CI.** `main`, weekly and manual runs stay full, so release authorisation is unchanged. Only pull requests select.
- **Source viewer.** A Vite virtual module calls the CLI's `filesFor` / `transformContent`; no second transformer.

## Quartz stability

**Not promoted, for any Angular range.** Angular 22: `@quartz-headless/*` 0.16.0 (latest) declares Angular `^21`, so a
strict install fails. Angular 21.2: the stated criteria include visual parity and behavioural evidence for every family,
which this plan did not produce, and the manual assistive-technology rows are untested.

## CI measurements

Baseline, runner time summed over successful jobs: CI on the plan 16 pull request (`47369216099`) 5365 s, plus Contract
Evidence on the same commit (`47369216092`) 3453 s; CI on `main` (`47403367313`) 6859 s, wall 24 min.

Expected, **computed from those job durations, not yet measured on a narrow pull request**: a library pull request
loses the 3453 s of duplicate evidence (39 % of 8818 s); an agent-skill-only change would run static, unit, packages and
published (about 820 s). This pull request touches shared files and therefore runs everything.

Measured on this pull request (`47438200008`, head `6f8de62`): all 25 jobs that ran passed, 3993 runner-seconds, about
11 min wall. Against the plan 16 pull request's 8818 s (CI plus Contract Evidence) that is 55 % less. It is not a
like-for-like comparison: the two pull requests differ, and Angular 22 Quartz and compatibility no longer run on pull
requests. A narrow pull request has not been measured.

One loss to know about: Contract Evidence also ran Angular 22 Quartz and compatibility on pull requests. CI runs those
on `main`, weekly and on manual dispatch, not on pull requests.

## Semver

`@voltui/components` 1.5.0 candidate (adds `reopen()`), `@voltui/cli` 1.5.0 candidate (`volt theme`), `@voltui/agent`
0.7.0 candidate (skill text). All join the pending line of plans 14–16; npm still serves 1.4.1 / 1.4.0 / 0.6.1. No
manifest bumped.

## Next steps, in order

1. Fix the Glossa credential, then homepage copy and the missing page notes.
2. Quartz live demo hosts.
3. Parity inventory and screenshot harness (workstream B), then the exception audit (C).
4. Finish the consumer matrix (H) and artifact reuse (F4–F5).

## Verification

Local runs, macOS, 2026-12-04.

| Check                                                                                                                                                                                                                                                                 | Result                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typecheck`, `typecheck:recipes`, `typecheck:storybook`, `lint`, `test:coverage`, `build:lib`                                                                                                                                                                         | pass                                                                                                                                                                                                                       |
| `check:generated`, `check:ai-docs`, `check:docs-completeness`, `check:contrast`, `check:dogfood`, `check:workflows`, `check:storybook`, `check:copied-source`, `check:mcp-examples`, `check:examples`, `check:licenses`, `check:i18n-snapshots`, `docs:content:check` | pass                                                                                                                                                                                                                       |
| `pack:cli`, `pack:lib`, `pack:agent`, `check:upgrade`, `check-published`                                                                                                                                                                                              | pass                                                                                                                                                                                                                       |
| `format:check`                                                                                                                                                                                                                                                        | 5 files fail, none touched by this branch                                                                                                                                                                                  |
| `test:e2e:consumer`, `test:e2e:consumer-cli`, `build:storybook`, `test:storybook`                                                                                                                                                                                     | pass                                                                                                                                                                                                                       |
| `check-angular-compat` 21 and 22                                                                                                                                                                                                                                      | pass                                                                                                                                                                                                                       |
| `check-consumer` 21.2.0 (strict install) and 22 (Quartz with `--legacy-peer-deps`), Chromium, Firefox, WebKit, including both copy-only apps                                                                                                                          | pass                                                                                                                                                                                                                       |
| `check-quartz-consumer` 21.2.0                                                                                                                                                                                                                                        | pass                                                                                                                                                                                                                       |
| `check-quartz-consumer` 22                                                                                                                                                                                                                                            | 601 passed, 14 skipped, 3 Firefox axe tests over the 30 s timeout (machine load average 19–33). The axe tests alone with a temporary 120 s timeout: 4 passed in 30–35 s, no violations. The committed timeout is unchanged |
| `test:e2e:contracts`, three engines                                                                                                                                                                                                                                   | 557 passed, 12 skipped, 1 Firefox failure (combobox "Searching…", a transient state, load average 30+); 5/5 on repeat; neither the component nor the test is touched by this branch                                        |
| docs: SSR 61/61, SEO, e2e Chromium and Firefox (184 passed, 258 skipped), hydration and redirects 126                                                                                                                                                                 | pass                                                                                                                                                                                                                       |
| Recipes: SSR 83/83, SEO, e2e 600                                                                                                                                                                                                                                      | pass                                                                                                                                                                                                                       |
| `release:readiness`                                                                                                                                                                                                                                                   | blocks only on the version bumps this plan does not make                                                                                                                                                                   |

Not run: manual screen-reader checks (untested). GitHub Actions on `6f8de62`: all checks passed (deploy jobs skipped).

## Limitation found

On Angular 22, `volt composition|starter add --base=quartz --install` fails with npm `ERESOLVE`, because Quartz 0.16.0
declares Angular `^21`. The files stay written and the CLI prints the install command; the consumer decides whether to
add `--legacy-peer-deps`. The consumer harness does exactly that. The CLI does not add the flag itself.

## Audit remediation ledger

| Finding                                                             | State                                                       |
| ------------------------------------------------------------------- | ----------------------------------------------------------- |
| A controlled dialog could not be reopened from its `closed` handler | fixed, tests in both engines; real-browser evidence pending |
| Contract Evidence duplicated CI on every library pull request       | fixed (manual only)                                         |
| Local theme could not be owned without the components package       | fixed (`volt theme`)                                        |
| Website did not follow the chosen backend and distribution          | partial (demos and per-backend API pending)                 |
| Visual parity between backends not proven                           | open                                                        |
| `contract-exceptions.json` not audited                              | open                                                        |
