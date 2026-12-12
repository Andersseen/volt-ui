# Plan 24 — evidence

Measured on macOS (Darwin 27.2.0, Node 22.23.1) with the Playwright builds of Chromium, Firefox and WebKit. No real
Safari, phone or assistive technology was used. Entry: `40640795` (`main`); the audit that opened the plan read
`440fe673`.

## Baseline, before any change

| Check                    | Result on `40640795`                                      |
| ------------------------ | --------------------------------------------------------- |
| Unit suite               | 245 files, 3288 passed, 4 skipped                         |
| `pnpm check:published`   | failed, 4 errors (exceptions that had become true)        |
| `pnpm release:readiness` | ready                                                     |
| New contracts, old code  | 38 failed, 262 passed: the failures are the defects below |

## Defects, each reproduced before its fix

| Defect                                                                              | Engines       | Root cause                                                              | Proof                                              |
| ----------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------- | -------------------------------------------------- |
| Post-release deploy blocked by published exceptions                                 | n/a           | exceptions outlived the release that made their subject work            | `scripts/lib/published-expiry.mjs` specs           |
| Option+Tab left an open Dialog or Drawer in WebKit                                  | both          | the focus traps wrap on the last tabbable in DOM order only             | `e2e/contracts/overlays.spec.ts`                   |
| Select did not flip on its first open near an edge                                  | ng-primitives | the outlet registered for positioning after the first placement         | `two-engine-select-positioning.spec.ts`            |
| Navigation Menu reopened after Escape                                               | ng-primitives | the pending hover timer was not cancelled                               | the same spec                                      |
| Virtualized Combobox options had no position or set size                            | both          | only mounted rows exist, and nothing said where they sit                | virtual selection contract                         |
| `VoltDialogRef.closed` resolved before focus returned                               | ng-primitives | it followed ng-primitives' `closed`, not `afterClosed`                  | `dialog-root.spec.ts`                              |
| A clicked Dialog or Drawer trigger did not get focus back in Safari                 | Quartz        | Safari does not focus a clicked button, so there was nothing to restore | `two-engine-drawer-reflow.spec.ts`                 |
| Virtualized Select lost the keyboard from its second open; Escape closed the Drawer | Quartz        | Quartz drops the list element on close; Volt projects the same element  | `two-engine-select-positioning.spec.ts`, finding 8 |
| Recipes server log: `window is not defined`                                         | n/a           | `readChoice` had no server guard                                        | Recipes browser run, log clean                     |
| Evidence summary counted `test.fail()` as passed                                    | n/a           | Playwright reports a failing expected failure as `expected`             | `scripts/contract-evidence-summary.spec.mjs`       |

One defect was introduced on this branch and fixed on it: the Option+Tab fix added a shared file the CLI did not copy,
so copied Dialog and Drawer did not compile (`cli/tests/shared-files.spec.js`). It never reached `main` or npm.

## Test-harness artifacts (not product defects)

- **Parity, WebKit `sidebar` and `tabs`:** WebKit returns an earlier theme's computed styles for elements that are not
  rendered (an inactive tab panel). The same panel is correct once shown. The harness now renders hidden subtrees once
  after switching theme, on both engines; no tolerance or known difference changed.
- **Lifecycle measurement:** 8 to 109 "leaked" nodes per cycle were handles the script itself kept
  (`waitForSelector`, a `waitForFunction` returning a node). One node per typed value remains, the same as for a bare
  `<input>` (200 nodes over 200 cycles): the browser's undo history.

## Integrated application

`e2e/quartz-consumer/admin.ts`, built strict and AOT from packed artifacts in four ways (ng-primitives and Quartz, npm
package and CLI copy; the copies install without `@voltui/components`). Angular 22, three browsers: 664 passed, 14
skipped across the whole consumer suite. The skips include the axe scans of the main admin flow in Firefox, where axe
crashes the tab on the next keystroke (the same limitation as `a11y-paint.spec.ts`).

## Accessibility

- Automated only: axe with the WCAG 2.2 AA tags, ARIA contracts, keyboard paths. Not a conformance claim.
- **Target size:** range slider thumbs are 20×20 and checkboxes 16×16. The admin application passes axe's
  `target-size` rule with the normal composition (label beside the control, spacing around it). No size was changed.
- **Manual checks: none performed.** `docs/quality/manual-a11y-checklist.md`, every row open.

## Lifecycle and performance

Production admin build, Chromium, 5 warm-up and 50 measured cycles (200 for filtering and the drawer), two forced
collections before each reading. Raw data: [`raw/lifecycle-50.json`](raw/lifecycle-50.json),
[`raw/lifecycle-200.json`](raw/lifecycle-200.json); method: `scripts/measure-lifecycle.mjs`.

- No scenario retains event listeners or elements on either engine; no library leak was found.
- Heap rises by 0.3 to 1.3 MB over 50 cycles and by 1 to 1.7 MB over 200: it does not grow in proportion to the cycles.
- Timings are informational and include the engines' own delays (a Quartz tooltip waits its show delay every time;
  ng-primitives skips it shortly after a close).
- Admin app bundle, gzip: ng-primitives 342.0 kB, Quartz 316.3 kB (package mode). Unpacked library package: 3,295,224
  bytes against 3,279,082 for published 1.6.0 (+0.5%).

Limitations: one machine, headless, Chromium only; no CPU throttling, timers or observers counted directly.

## Workarounds after this plan

| Workaround                                              | Classification                             |
| ------------------------------------------------------- | ------------------------------------------ |
| Combobox popup width and shift                          | Upstream issue (finding 1)                 |
| Combobox typed text and caret restoration               | Upstream issue (finding 2)                 |
| Submenu close (`submenu-close.ts`)                      | Upstream issue (finding 3)                 |
| Tooltip `w-max`                                         | Upstream issue (finding 4), measured again |
| Menu item acting on its own element                     | Upstream issue (finding 5)                 |
| Menu `closed` forwarded only while connected            | Upstream issue (finding 6)                 |
| Menu first item refocused a frame after opening         | Upstream issue (finding 7), no code        |
| Select list element handed back on open                 | Required, new (finding 8)                  |
| Modal Tab wrapping (`modal-tab-wrap.ts`)                | Required, both engines                     |
| Quartz Dialog and Drawer trigger focused before opening | Required, Safari                           |
| `replaceQuartzIds`                                      | Volt-specific API responsibility           |
| Combobox filtering, live region, value accessor         | Volt-specific API responsibility           |
| Tooltip focus-descendant `aria-describedby`             | Volt-specific API responsibility           |
| Toast stack presentation over Quartz's queue            | Presentation responsibility                |
| Published-package exceptions that had become true       | Removed                                    |

Findings 1 to 7 are numbered as in `docs/headless-backends.md` and were checked again on Quartz 0.17.0. No upstream
repository was modified and nothing was reported upstream from here.

## Validation on the branch

| Gate                                                                                                                                                                               | Result                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Lint, typecheck (library, apps, Storybook), library build                                                                                                                          | passed                                                                                         |
| `check:generated`, `check:examples`, `check:mcp-examples`, `check:backend-migration`, `check:copied-source`                                                                        | passed                                                                                         |
| `check:workflows`, `check:licenses`, `check:ai-docs`, `check:docs-completeness`, `check:contrast`, `check:package-docs`, `check:storybook`, `check:dogfood`, `check:visual-parity` | passed                                                                                         |
| `check:upgrade` from 1.6.0 and 1.4.0                                                                                                                                               | passed, after teaching it about a second changed shared helper                                 |
| Unit suite, 8 shards                                                                                                                                                               | 251 files, 3307 passed, 5 skipped (one stale Recipes catalog mirror found and fixed)           |
| Browser contracts                                                                                                                                                                  | Chromium 439 passed, 2 skipped; Firefox 436, 5; WebKit 432, 9; no failures                     |
| Visual parity, three browsers                                                                                                                                                      | 135 passed                                                                                     |
| Consumer browser suite (`playwright.consumer.config.ts`), three browsers                                                                                                           | 80 passed, 1 skipped                                                                           |
| `check-quartz-consumer` 22                                                                                                                                                         | 664 passed, 14 skipped                                                                         |
| `release:readiness`                                                                                                                                                                | not ready by design: components and CLI changed since 1.6.0 and need the minor bump at release |
| `prettier --check .`                                                                                                                                                               | 8 warnings, all in files this branch does not touch                                            |

**Not run on this machine after the last changes**, left to the pull request CI: coverage, production builds of both
apps, SSR and SEO checks, Storybook build and tests, the docs and Recipes browser suites, `check:consumer`,
`check-quartz-consumer` 21.2.0, `check:angular-compat`, `check:published`. They were cut to keep the machine's memory
within bounds; none of them is reported as passed.
