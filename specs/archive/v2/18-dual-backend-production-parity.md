# Plan 18 — Dual backend experience and production parity

**Entry:** `d6f4193` (`main`, merge of #296).
**Branch:** `feat/dual-backend-production-parity`.
**Status:** **executed, with the open items listed under "Not done".** Quartz stays experimental. Nothing was
published or deployed.

The work list was the "Missing" column of Plan 17's table. No component family was added: 45 families, 34 with a Quartz
implementation, 11 shared, 63 compositions, 2 starters, as before.

## State by workstream

| Workstream              | State    | Delivered                                                                                                                                                                | Not done                                                                                                    |
| ----------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| A homepage positioning  | done     | A landing section with the dual-backend position, counts from the generated classification, the site-wide picker and the install command it produces; en/es/uk in Glossa |                                                                                                             |
| B backend-aware demos   | done     | Every live demo has a statically compiled Quartz twin (43 hosts, 6 shared); `app-backend-demo` mounts the selected engine and names the one on screen; e2e proves it     |                                                                                                             |
| C backend-specific API  | done     | The API reference reads the Quartz entry point's own inputs, outputs, types and defaults; what either entry lacks is stated next to the tables                           |                                                                                                             |
| D visual parity         | done     | `e2e/visual-parity`: 44 of 45 families, 100 states, three browsers, against the production build; 22 known differences with reasons; nine defects fixed (below)          | Before-screenshots of the fixes were not kept (below); reduced motion and density are not separate passes   |
| E behavioural parity    | done     | Every API difference recorded and classified, enforced by two generators; controlled dialog reopening in three browsers on both engines; upstream reproductions written  | Three missing adapters stay open (below)                                                                    |
| F Quartz stability      | assessed | **Not promoted**, with a finite list of what is left                                                                                                                     |                                                                                                             |
| G themes and ownership  | partial  | Theme Studio's TypeScript export follows the chosen distribution; `generate_cli_command` builds `volt theme` commands, version-aware                                     | The consumer matrix was not extended; no new upgrade scenario was added                                     |
| H Recipes and Storybook | partial  | Storybook's backend page states the real coverage (generated) and that its canvases run on ng-primitives                                                                 | The Recipes note that previews run on ng-primitives (needs a Glossa key: the credential was rejected again) |
| I CI                    | partial  | A parity job that reuses the docs build artifact; parity scope in the fail-closed gate; a Quartz change now selects the two-engine contracts                             | Library build reuse across jobs (evaluated, below); measurements on a narrow pull request                   |

## D. Visual parity

**Method.** The docs site renders each live demo from one template compiled against both entry points, so the two
renderings differ only by the engine. The suite loads each family with one engine and then the other **in the same
browser** and compares, with no stored baseline: the element list (aligned, so one extra wrapper is one structural
difference), role, box relative to the demo, 40 computed style properties, and an 8×8 block pixel difference of a
screenshot. `e2e/visual-parity/inventory.json` holds the fixture of each family, its states, and the differences that
are known, each with a reason. A known difference that is not observed fails, as an unexpected one does.
`pnpm check:visual-parity` fails when a family has neither a fixture nor a recorded exclusion.

**Coverage, risk-based.** Initial state in five combinations that together use every palette, every style, light and
dark, and the three densities (`volt/sharp/light/comfortable`, `ember/brutal/dark/compact`,
`glacier/retro/light/spacious`, `dusk/ghost/dark/comfortable`, `sage/soft/light/compact`), at 360 px, and each
interactive state in the first two. It is not the 5 × 5 × 2 × 3 product. Animations are finished before measuring, so
reduced motion is not a separate pass. `theme` is excluded: it has no rendering of its own.

**Result, against the production build (`vite preview`), 2026-12-08.**

| Browser  | Families passing | Captures compared | Element pairs | Unexpected differences |
| -------- | ---------------- | ----------------- | ------------- | ---------------------- |
| Chromium | 44 / 44          | 376               | 5096          | 0                      |
| Firefox  | 44 / 44          | 376               | 5096          | 0                      |
| WebKit   | 44 / 44          | 376               | 5096          | 0                      |

One invocation, 132 tests passed in 8.8 minutes; the per-family numbers are in
`specs/v2/evidence/plan-18/visual-parity.json`. Before that definitive pass, each browser had failed at least once for
the harness reasons described next, and the suite was repeated after each fix.

Passing means: no difference outside the 22 recorded ones. It does not mean the two engines are identical; the
recorded differences are real and listed in the inventory (accordion visibility, date-picker button host and six-week
grid, the dialog and drawer wrapper, navigation-menu roles, select focus model, **toast stack order and gap**).

**Harness noise that was removed, not hidden.** Each was reproduced on a family that shares one source between the
engines, which no engine difference can explain: boxes are compared to half a pixel, the step they are rounded to
(Firefox's table layout moves the same shared table by one step between two loads); a page, or the lazy chunk of the selected engine, that the preview server did not deliver is requested once more (with nine browsers at once a chunk took 8.7 s and its import stalled; a comparison is never retried); the pointer is parked after
opening a modal overlay or an accordion item, because whether the covered trigger still counts as hovered differs per
run in WebKit.

**Defects found and fixed** (commit `9a8fda3`):

| Family        | Defect                                                                                   | Owner | Fix                                                            |
| ------------- | ---------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------- |
| tooltip       | Quartz wrapped "Add to library" into three lines                                         | Volt  | `w-max` on the content                                         |
| popover       | Declared offset 8 in both; the default backend never applied it (4 shipped), Quartz did  | Volt  | 4 declared in both                                             |
| combobox      | Quartz popup 18 px off the field (anchored to the input)                                 | Volt  | The popup is shifted to the field                              |
| combobox      | Quartz lost typed text when it stopped matching the selection, and the first key on `''` | Volt  | Typed text and caret restored; two contract tests              |
| select        | The default backend never painted the active option                                      | Volt  | `data-[active]` classes in both                                |
| select        | Quartz popup 4 px away from the trigger                                                  | Volt  | Offset 0                                                       |
| dropdown menu | A keyboard-focused item was invisible in both engines                                    | Volt  | `focus-visible` paint; browser contract                        |
| dropdown menu | Opened with the pointer on the default backend, arrow keys did nothing                   | Volt  | The first arrow / Home / End enters the list; browser contract |
| toast         | Quartz stack was a fixed 24rem wide                                                      | Volt  | Content-sized, as on the default backend                       |

**Before and after.** The screenshots taken before these fixes were in a session scratch directory that was cleared
before they were copied into the repository, so there is no before-set in `specs/v2/evidence/plan-18/`. What remains
is the measured values above, the tests that fail without each fix, and the parity reports of the final runs
(`specs/v2/evidence/plan-18/visual-parity.json`).

**A regression of this milestone, found by the docs e2e suite and fixed.** Moving each demo into its own host
(workstream B) put its content two levels below the preview frame, whose `[&>*]:mx-auto` no longer reached it: a demo
that constrains its own width was pinned left instead of centred, in both engines alike, so the parity suite could not
see it. `app-backend-demo` repeats the rule for the host's children. The same run found a homepage test that now
matched two "Copy the install command" buttons, and a server-render assertion that cannot hold against the static
preview; the assertion now also runs against the worker (`e2e/ssr-docs.spec.ts`).

**Found, not fixed.** `volt-button`'s host is `display: inline`, so an overlay anchored to it in an inline context
measures the line box (both engines, identical, older than this plan). The toast stack of several notifications
differs between engines and is Volt's to align.

## E. Behavioural parity

**Exception audit.** `lib/quartz/contract-exceptions.json` now records every difference between the two public APIs,
not only exports: added and omitted inputs and outputs, and inputs declared with another type, each kind with a class.
`cli/lib/backend-support.js` (exports, omitted inputs, a reason and a class per entry) and
`scripts/generate-api-reference.mjs` (member-level, from the extracted API) fail on a difference that is not recorded
and on an entry that no longer describes one. Result: **43 differences in 18 families: 23 intentional, 17 upstream
limitations, 3 missing adapters, 0 Volt defects, 0 obsolete.** The table is generated into
`docs/headless-backends.md`.

The three missing adapters, left open: the tooltip arrow on Quartz (the popover arrow is already drawn from the same
geometry); the `opened` / `closed` outputs of the dropdown trigger, which only the Quartz entry declares; and the
Quartz toast's swipe, exit animation and stack layout, which Volt renders.

**Dialog reopening in a real browser** (`e2e/contracts/dialog-reopen.spec.ts`, its own page entry because the Angular
compatibility project installs no Quartz packages): reopen from `(closed)`, `reopen()` from `(openChange)`, two writes
in one turn, writes across four frames, a `close` callback kept from a replaced instance, exactly one `(closed)` per
close, and no portal, backdrop or heading left behind; seven tests × two engines × three browsers, all passing. No
defect was found: the jsdom fix of Plan 17 holds in browsers.

**Upstream limitations** (Quartz 0.16.0), each with a minimal reproduction in `docs/headless-backends.md` and none
patched upstream: the menu's deferred first-item focus supersedes a key pressed in the same frame; the combobox
anchors its popup to the input; clearing a combobox selection by typing rewrites the input; an overlay's width is
measured at its first position.

## F. Quartz stability

**Not promoted, for any Angular range.** What this plan closed: visual parity evidence for every family with a
rendering, the API audit, real-browser dialog evidence. What is left, and it is a finite list:

1. A Quartz release whose peers include Angular 22, proven by `check-quartz-consumer 22` without
   `--legacy-peer-deps`. 0.16.0 declares `^21`.
2. A manual assistive-technology pass of the Quartz overlay and composite families (VoiceOver and NVDA). **Not
   performed**, in this plan or any earlier one.
3. The three missing adapters above closed, or accepted in writing as permanent differences.
4. The toast stack difference resolved (the one Volt-owned visual difference left in the inventory).
5. The parity job green on `main` in three browsers over consecutive full runs, so the evidence is CI's, not a
   workstation's.
6. An upstream statement of API stability; Quartz is 0.x.

Promotion for Angular 21.2 alone was considered and rejected: items 2 to 5 do not depend on the Angular version.
ng-primitives stays the default.

## G and H

- **Theme Studio.** The TypeScript export follows the site-wide package / CLI copy choice through the canonical
  distribution transform (`uiCustomColor` from `./ui/theme`), with its own toggle; the stylesheet and project file are
  the same for both distributions and both backends.
- **MCP.** `generate_cli_command` takes `theme-list`, `theme-info`, `theme-add`, `theme-diff`. A `cliVersion` older
  than `cli.theme` (1.5.0) gets an error with the import that works today; a `backend` is answered with a note (one
  theme serves both), never an invented `--base`.
- **Storybook.** The foundations page said nine families were covered; the sentence is now generated, and the page
  says the canvases run on ng-primitives.
- **Not done.** The six-configuration consumer matrix of Plan 17 was not extended. Recipes previews still run on
  ng-primitives whichever backend is selected; the sentence that would say so needs a Glossa key, and the Glossa MCP
  rejected the configured credential in this session, so no site copy was added after workstream A.

## I. CI

- New `parity` scope and job. It downloads the `build-files` artifact the e2e and SSR jobs already share, so it adds
  browser time and no build. Chromium on pull requests; three browsers on `main`, weekly and manual runs. The aggregate
  check knows the job and fails closed when it is selected and skipped. Locally a full browser pass takes about three
  minutes with three workers.
- A change under `lib/quartz` now also selects `contracts` (the two-engine dialog contract), `web` and `parity`.
- `pnpm check:visual-parity` runs in the static job.
- **Library build reuse, evaluated and not done.** The three `contracts` legs each run `pnpm build:lib` (about a
  minute). A shared build job would save roughly two of those minutes and cost a setup, an upload and three downloads:
  about a minute net, for one more job in the gate. Not worth the coupling.
- **Not measured.** Runner time of this pull request and of a narrow one; Plan 17's numbers are still the latest.

## Verification

Run locally on 2026-12-08 (macOS, Playwright's Chromium, Firefox and WebKit). Only what was executed is listed.

| Check                                                                                 | Result                                                                    |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm lint`, `pnpm format:check`                                                      | pass (0 errors)                                                           |
| `pnpm typecheck`, `typecheck:recipes`, `typecheck:storybook`                          | pass                                                                      |
| `pnpm test:coverage`                                                                  | 3163 passed, 239 files                                                    |
| `check:generated`, `ai-docs`, `docs-completeness`, `contrast`, `dogfood`, `workflows` | pass                                                                      |
| `check:storybook`, `visual-parity`, `i18n-snapshots`, `copied-source`, `licenses`     | pass                                                                      |
| `pnpm docs:content:check`                                                             | pass                                                                      |
| `pnpm test:e2e:contracts` (three browsers)                                            | 606 passed, 12 skipped                                                    |
| `pnpm test:e2e` against `vite preview` (Chromium, Firefox)                            | 298 passed                                                                |
| `pnpm test:e2e:ssr` (Cloudflare worker)                                               | 62 passed                                                                 |
| `pnpm test:e2e:parity` against the production build (three browsers)                  | 132 passed                                                                |
| `node scripts/check-angular-compat.mjs 21` / `22`                                     | 165 passed each (22 on the second run, see below)                         |
| `node scripts/check-quartz-consumer.mjs 22` / `21`                                    | 604 passed each (21 on the second run, see below)                         |
| `pnpm check:consumer`                                                                 | pass (54 starter tests among others)                                      |
| `pnpm test:e2e:consumer`, `test:e2e:consumer-cli`                                     | 27 passed, 22 passed                                                      |
| `pnpm pack:lib`, `pack:cli`, `pack:agent` (dry run)                                   | 48, 519 and 15 files                                                      |
| `pnpm check:examples`, `check:mcp-examples`, `check:upgrade`                          | pass                                                                      |
| `pnpm check:published`                                                                | pass for 1.4.1 / 1.4.0 / 0.6.1                                            |
| `pnpm build:storybook`, `pnpm test:storybook`                                         | built; 29 passed                                                          |
| `pnpm check:ssr`, `check:ssr:recipes`                                                 | 61 of 61 and 83 of 83 routes rendered in the worker                       |
| `pnpm check:seo`                                                                      | pass                                                                      |
| `pnpm build:recipes` and its e2e on the worker (Chromium)                             | 300 passed                                                                |
| `pnpm release:readiness`                                                              | `bump-required` for the three packages, as expected with no bump (Semver) |

Two intermittent failures were seen and are not explained away:

- **Combobox inside a dialog (the transient failure Plan 17 reported in Firefox).** Seen once here in Chromium, on Angular
  22 against the packed package: after typing, `ArrowDown` and `Enter` left the typed text in the input. The test sent
  the arrow without waiting for the filtered option and tolerated a missing active option with an `if`. With the wait
  alone it still failed twice in 655 runs (both in the first 75, in Chromium; their output was not captured), so the
  wait is not the whole story. It now also requires `aria-activedescendant` before `Enter`, so a lost key and a lost
  commit fail on different lines: 150 of 150 in three browsers, and 165 of 165 on the repeated Angular 22 check.
  Keyboard handling is ng-primitives' own; root cause not found, and if it returns the failing line says where to look.
- **axe scans in `e2e/quartz-consumer` (the "Quartz axe timeouts").** Seen once on Angular 21: four Chromium tests used
  their whole 30 s, three of them on a click after the scan and with **ng-primitives** consumers among them; every
  other axe test of the same run took under 6 s. The same command passed 604 of 604 when repeated alone. It is a hang
  in Chromium under load, independent of the engine, not a slow Quartz scan; a longer timeout would not cure it and
  none was added. Root cause not found.

Not run locally: Linux runners, the `deploy-*` jobs, manual assistive-technology passes.

## Semver

No manifest bumped. Everything joins the pending candidates: `@voltui/components` 1.5.0 (fixes above, additive),
`@voltui/cli` 1.5.0 (copied source of the same fixes), `@voltui/agent` 0.7.0 unchanged. npm serves 1.4.1 / 1.4.0 /
0.6.1. One visible change for Quartz users: the popover's default offset goes from 8 to 4, the value the default
backend always rendered.

## Audit remediation ledger

| Finding (Plan 17 ledger)                                            | State                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| A controlled dialog could not be reopened from its `closed` handler | fixed; real-browser evidence in three browsers, both engines       |
| Website did not follow the chosen backend and distribution          | fixed: demos, API reference, install commands, Theme Studio export |
| Visual parity between backends not proven                           | proven for 44 of 45 families, with 22 recorded differences         |
| `contract-exceptions.json` not audited                              | audited and enforced: 43 differences classified                    |
| Quartz stability                                                    | still experimental; six criteria left                              |
