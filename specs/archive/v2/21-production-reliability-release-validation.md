# Plan 21 — Production reliability and release validation

**Entry:** `f038363e` (`main`, after the Plan 20 merge and the 1.5.0 release).
**Branch:** `feat/production-reliability-release-validation`.
**Status:** done with open items (see "Open questions"); pull request open, not merged, not published, not deployed.

Source: the independent audit of 2026-12-11 (findings VOLT-AUD-001 to 016; not committed, the report is the auditor's).
Plan 20's work is kept as it is: its toast queue, backend loading, parity fonts and package documentation are not
reimplemented. The 1.5.0 release workflow (run 48737627623) published `@voltui/components` 1.5.0, `@voltui/cli` 1.5.0
and `@voltui/agent` 0.7.0 before this plan started; this branch prepares 1.5.1 / 1.5.1 / unchanged.

No component family, engine or translation system is added. 45 families, 34 Quartz implementations, 11 shared,
63 compositions and 2 starters, as before.

## Dependency changes (GUARDRAILS rule 10)

- **`angular-movement` `^1.2.0` → `^1.7.0`** (site only; the library does not depend on it). 1.2.0 called
  `Animation.commitStyles()` on elements that had left the document, which throws `InvalidStateError`
  (VOLT-AUD-014). 1.7.0, published by its maintainers, guards that call. The Angular Movement repository was not
  modified; only a published release is consumed.
- **Three `pnpm-workspace.yaml` overrides** (build toolchain only, VOLT-AUD-015), each inside the range its parent
  declares, so nothing is forced past a declared range: `nitropack>@vercel/nft` 1.11.22, `beasties>css-what` ^8.1.0,
  `minimatch@>=11.0.1 <11.0.10` ^11.0.12. No `--force`, no `pnpm audit --fix`.

No new package.

## Audit remediation ledger

| Finding                                      | Disposition                  | Evidence (this branch)                                                                                                                                                                                                                                                                                | Remaining                                                                                          |
| -------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 001 Narrow right Drawer clips a form         | **fixed**                    | A. Drawer content scrolls; ng-primitives Drawer scrolls focused fields into view; Combobox `min-w-0`; composition uses `grid-cols-[minmax(0,1fr)]`. `two-engine-drawer-reflow.spec.ts`: 5 styles × light/dark, four sides, 320/360 px, both engines, 3 browsers, with a causal and a negative control | Ships with 1.5.1                                                                                   |
| 002 Published Input OTP loses its name       | **fixed in 1.5.0, verified** | I. The OTP name contract run against the npm tarballs: 1.5.0 passes in 3 browsers on both engines; 1.4.1 reproduces the defect                                                                                                                                                                        | None                                                                                               |
| 003 Quartz 0.16.0 blocks strict Angular 22   | **blocked upstream**         | K. npm re-read 2026-12-11: `@quartz-headless/core` and `primitives` `latest` 0.16.0 (2026-10-29), peers `@angular/* ^21.0.0`. No peer widened, no override, no `--legacy-peer-deps` claim                                                                                                             | A Quartz release whose peers admit Angular 22                                                      |
| 004 Hosted SSR evidence lost to provisioning | **fixed**                    | B. Browser jobs pin `ubuntu-24.04` (enforced by `check:workflows`); cache key includes image and browser revisions; provisioning failures are annotated as infrastructure                                                                                                                             | Confirm on two consecutive `main` runs after merge                                                 |
| 005 Quartz Toast discards hidden members     | **fixed in 1.5.0, verified** | I. Toast contract against npm 1.5.0: 3 browsers pass (one cold-cache flake, then 15/15); 1.4.1 reproduces queue and stack defects                                                                                                                                                                     | None                                                                                               |
| 006 Recipes backend selector vs preview      | **fixed**                    | H. "Live preview: ng-primitives" badge on every preview; `e2e/recipes/preview-engine.spec.ts` 12/12 (en/es/uk, desktop/375 px)                                                                                                                                                                        | Deployed with the site (not done here)                                                             |
| 007 Transient visual parity discrepancy      | **mitigated**                | B. Each suite writes its own output (concurrent suites deleted each other's evidence); the parity spec gains a 1 px negative control. No global tolerance widened, no component masked                                                                                                                | Two consecutive green `main` parity runs after merge                                               |
| 008 MCP generates unavailable usage          | **fixed**                    | F. `get_usage_example` withholds an example the installed version cannot honour and returns `versionGate`; 1.4.1/1.5.0, both engines, package/copy, unknown versions; server tests 110/110                                                                                                            | Deployed with the site                                                                             |
| 009 Exact words outrank intent               | **improved**                 | G. Negation cues, `pane`/`async` mapping. Audit set top-1 75% → 100%; new held-out set (21, frozen before the change) top-1 57.1% → 61.9%, MRR 0.778 → 0.810; every earlier floor kept                                                                                                                | Held-out top-1 below 70%; no further tuning on seen failures                                       |
| 010 Quartz API exceptions affect migration   | **fixed (documented)**       | H. Generated "Switching a project to Quartz" (13 families); `check:backend-migration` compiles all 37 dropped inputs on both entries                                                                                                                                                                  | The exceptions themselves (upstream limitations)                                                   |
| 011 Native Select status disagreement        | **fixed**                    | H. One counting rule in COMPONENT_STATUS.md, enforced by `product-facts.spec.ts`                                                                                                                                                                                                                      | None                                                                                               |
| 012 Manual AT evidence                       | **open, NOT TESTED**         | K. Priority rows 29–31 added; no assistive-technology session was available. Nothing is claimed                                                                                                                                                                                                       | A human session with VoiceOver, NVDA and TalkBack                                                  |
| 013 Storybook axe scans overlap              | **fixed**                    | C. The smoke test owns the only axe run per story (`a11y.manual`), counts runs and keeps a negative control. Accessibility verification stays on                                                                                                                                                      | None                                                                                               |
| 014 Locale change animation exception        | **fixed**                    | D. 153/80/87 errors → 0 in 3 browsers (production build); `e2e/motion-lifecycle.spec.ts` 18/18, in CI per parity browser. No global error handler                                                                                                                                                     | Deployed with the site                                                                             |
| 015 Build toolchain advisories               | **reduced**                  | E. `pnpm audit` 31 → 25 (`evidence/plan-21/audit-summary.json`)                                                                                                                                                                                                                                       | tar <8 (node-pre-gyp 2.0.3), readdir-glob's minimatch 10, Analog 2's esbuild 0.27: no fix in range |
| 016 HeroSplit timer test                     | **fixed**                    | C. The test selects HeroSplit's own 2200 ms interval; breaking the guard or the cleanup fails it                                                                                                                                                                                                      | None                                                                                               |

## A. Drawer (VOLT-AUD-001)

Commit `36ac63b7`, docs `db98627f`. Before/after screenshots and the causal check are in `evidence/plan-21/drawer/`.
The Drawer page gains a "Long content and narrow screens" section (Glossa keys `components.drawer.layout*`, en/es/uk).

## B. CI infrastructure (VOLT-AUD-004, -007)

Commit `4e52f2cf`. SSR shard 3 of main run 48494289013 had failed on an `ubuntu-26.04` image whose apt sources lacked the
archive. `check:workflows` now refuses a Playwright job on `ubuntu-latest`.

## C. Storybook and Recipes tests (VOLT-AUD-013, -016)

Commits `b50ea462`, `c018e296`.

## D. Animation lifecycle (VOLT-AUD-014)

Commit `a0b08b81`. `evidence/plan-21/motion/race-results.txt`: entry build 153/80/87 errors (Chromium/Firefox/WebKit,
motion on), 0 with reduced motion; angular-movement 1.7 alone 0; plus Reveal owning its animation 0. Reverting the
lockfile to reproduce on the e2e spec itself was not done; the scripted reproduction is the negative evidence.

## E. Toolchain advisories (VOLT-AUD-015)

Commit `4a440aa5`. After the overrides: `build:lib`, `build:all`, SSR 62/62, Recipes SSR 68/68, `check:licenses`.

## F, G. MCP (VOLT-AUD-008, -009)

Commits `c255806f`, `e3982d74`. The `versionGate` field is additive. Ranking evidence:
`evidence/plan-21/mcp-ranking-{before,after}.txt`.

## H. Catalog and documentation (VOLT-AUD-006, -010, -011)

Commits `35f27b73`, `34f0ee9d`, `33b72dc1`.

## I. Published OTP and Toast (VOLT-AUD-002, -005)

Commit `f31fa579`. `VOLT_PACKAGE_DIR` points the contract fixture at an unpacked npm tarball.
`evidence/plan-21/published/otp-toast-npm.txt`.

## J. Production Toast heap, upgrades and baselines

Plan 20 could not measure the ng-primitives toast heap in production: the two-engine fixture declares its components
inside a function, which AOT cannot compile, so its production build asks for the JIT compiler (reproduced here:
"JIT compiler unavailable" from `getCompilerFacade` in `NgComponentOutlet`). `e2e/consumer/toast-heap.html` has the same
show/dismiss cycle in top-level components, so `vite build` compiles it ahead of time (`ngDevMode` off, no `window.ng`).

`evidence/plan-21/toast-heap/` (`measure.mjs`, `retainers.mjs`, `results.txt`), Chromium, forced GC, 60 s duration:

| Engine               | 0 cycles | 30      | 60      | 300      | Growth   |
| -------------------- | -------- | ------- | ------- | -------- | -------- |
| ng-primitives        | 4.24 MB  | 5.64 MB | 6.89 MB | 15.94 MB | +11.7 MB |
| quartz               | 3.99 MB  | 4.36 MB | 4.50 MB | 4.94 MB  | +0.95 MB |
| ng-primitives, fixed | 4.06 MB  | 4.37 MB | 4.52 MB | 4.87 MB  | +0.81 MB |

Plan 20's explanation (dev-mode debug data) was not the production cause. The retaining path is a pending `DOMTimer` →
`NgpToastTimer` → `NgpToast` → its view: ng-primitives 0.132.0 (latest) never stops the timer it starts, so a dismissed
toast lives until its duration elapses (confirmed: the heap fell back after 62 s). `VoltToast` now stops it on destroy
(`restart({ persistent: true })`, a public member); a unit test that spies on the timers fails on the entry source.
Toast contracts 108/108 in three browsers. Commit `fb96be37`.

Consumer upgrades: `pnpm check:upgrade` (npm's CLI creates a project, this repository's CLI upgrades it) is part of the
verification below. Performance baselines: `specs/v2/bundle-baseline.json` is unchanged by this plan; the heap table
above is the new lifecycle baseline.

## K. Quartz compatibility and assistive technology (VOLT-AUD-003, -012)

Quartz: see the ledger. AT: `docs/quality/manual-a11y-checklist.md` rows 29–31, NOT TESTED. Commit `0f71e8f2`.

## Found during verification

- **Combobox focus race** (ng-primitives engine, pre-existing). The full contract run failed the Drawer keyboard test 4
  times in 20 under parallel load: with focus on the last button, Escape closed a Combobox list instead of the drawer.
  ng-primitives 0.132 opens the list on focus after `await portal.show()`; a blur during that wait closes nothing, so
  tabbing straight past left the list open beside the focused control. `VoltCombobox` closes it when focus has already
  moved on. A unit test fails on the entry source; the Drawer test is 20/20 in parallel afterwards and the whole
  contract suite passes in three browsers.
- **`check:upgrade` assumed an older published CLI.** Since npm serves CLI 1.5.0, whose shared helper equals the
  source's, its "refuse to overwrite an untouched older helper" steps could not happen and the check failed on `main`
  too. It now reads from the published package whether the helper differs and asserts the matching behaviour (refusal,
  or reuse with nothing replaced); `--from=<version>` picks the baseline and CI runs both `latest` and `1.4.0`.

- **Quartz Drawer left a partly visible control clipped** (pull request CI, all three browsers on Linux). Browsers do
  not scroll a control that focus reaches while it is partly visible, and only the ng-primitives drawer brought it into
  view; on macOS fonts the textarea fitted, so the local run passed. The Quartz drawer now does the same, the shared
  drawer contract checks both engines, and a browser test puts the panel's edge 40 px into the textarea on every
  platform (fails on Quartz without the fix in Chromium, Firefox and WebKit).
- **Catalog snapshots not in canonical form.** The two Drawer keys were inserted by hand; `pnpm i18n:snapshots refresh`
  rewrote them (same content, key order only). `check:i18n-snapshots` was not in the local run.

- **A third-party apt source failed the SSR shard before any test** (pull request CI, run 48800966208):
  `packages.microsoft.com` answered 403, so `apt-get update` and `playwright install-deps` exited 100 although the
  Ubuntu archive answered. The setup-playwright action now refreshes the index first and, only if that fails, sets
  aside the sources that are not the Ubuntu archive (named in a warning) and retries; a failing Ubuntu archive still
  fails provisioning.

## Release

`pnpm release:readiness` reported `@voltui/cli` as unchanged although its tarball's `registry/` copies
`packages/volt/src/lib`, the themes and the manifest (`cli/prepare-package.js`): the Drawer, Combobox and Toast fixes
would have reached copy-mode users only by chance. `PACKAGE_PATHS` now counts those paths for the CLI (test in
`scripts/release.spec.mjs`). Bumped with `pnpm release:bump patch --package=components --package=cli`:
`@voltui/components` 1.5.1, `@voltui/cli` 1.5.1, `@voltui/agent` 0.7.0 (no published file changed). No version that npm
already serves is reused; no 2.0. Publication is the Release workflow's, after merge.

## Verification

See the pull request for the run on this machine (macOS, Node 22.23.1) and the GitHub Actions results.

## Open questions

- Quartz on Angular 22 depends on an upstream release (003).
- No assistive-technology session (012).
- 007 and 004 are closed only after two consecutive green `main` runs.
- 015: the remaining 25 advisories need Analog 3 (a major upgrade) or upstream releases of node-pre-gyp and archiver.
- The `NgpToast` timer leak belongs upstream (ng-primitives); remove the Volt workaround once a release stops the timer
  on destroy.
- Observed, not fixed (out of scope): the docs Drawer page at 320 px overflows the document by 8–10 px from the site
  header's mobile menu and the API table.
