# Plan 20 — Release trust and production assurance

**Entry:** `a2e1e719` (`main`, merge of the Dependabot batch #300–#309).
**Branch:** `feat/release-trust-production-assurance`.
**Status:** done with open items (see "Open questions"); pull request open, not merged, not published, not deployed.

Source: the Kimi 3.1 Pro independent audit of 2026-12-10 (score 6.1/10, PARTIAL, medium confidence; audited commit
`3f40a120`, follow-up evidence `b946a770`). The score is capped by missing evidence; it is not a list of proven defects.

No component family, engine or translation system is added. 45 families, 34 Quartz implementations, 11 shared,
63 compositions and 2 starters, as before.

## New dependency (GUARDRAILS rule 10)

`@fontsource-variable/inter` (OFL-1.1, dev only). The visual-parity harness compares two engines rendering the same
text; the docs site loads Inter from Google Fonts, so whether each engine's page got the web font depended on an
external service during the run (the `b946a770` fix shares one response between the two captures, which removes the
asymmetry but not the dependency). The harness now serves Inter from this package instead of Google Fonts, for both
captures, and verifies which font each capture actually used. Production keeps loading Google Fonts; nothing ships this
package.

## Audit findings

| Finding                                     | Disposition            | Evidence (this branch)                                                                                                                                                                                                                                                                                                                                                                                            | Remaining                                                                                                                                                                      |
| ------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VOLT-AUD-001 Quartz strict install on ng 22 | **blocked upstream**   | npm metadata re-read 2026-12-10: `@quartz-headless/core` and `primitives` `latest` = 0.16.0 (2026-10-29), peers `@angular/core ^21.0.0`. No newer release. Not widened, no override. Strict install on Angular 21 passes; on 22 it needs `--legacy-peer-deps`, classified **unsupported** in the generated README table                                                                                           | A Quartz release whose peers admit Angular 22 (upstream)                                                                                                                       |
| VOLT-AUD-002 Silent backend-loading failure | **fixed**              | `backend-demo.ts`: idle / loading / ready / failed, the label names the mounted engine (never Quartz while the fallback shows), one automatic retry, "Try again" and "Reload page", stale-request ownership. 21 unit tests; `e2e/backend-loading.spec.ts` 54/54 (3 browsers × 6 tests × 3 repeats) against the production build; CI runs it in each parity browser with `--retries=0`                             | Deployed only when the site is deployed (not done here)                                                                                                                        |
| VOLT-AUD-003 Incomplete backend equivalence | **fixed (Volt-owned)** | Toast hidden queue past `maxToasts` on Quartz (8 unit tests that fail on the entry source; 108 contract tests in 3 browsers); RTL logical start/end and centred width on both engines; Input OTP `<label for>` naming on both engines (found here, browser contract 48/48). `contract-exceptions.json`: toast has no behavioural difference left; 41 audited differences (24 intentional, 17 upstream-limitation) | The 17 upstream limitations (`docs/headless-backends.md`); Quartz stays experimental                                                                                           |
| VOLT-AUD-004 Published onboarding mismatch  | **fixed in candidate** | Components README generated from the backend classification and exceptions (45 families, Angular table, 41 differences); CLI README (new, in the tarball) and LICENSE; agent README options generated from its help; `volt help` pins no version; `pnpm check:package-docs` gates all three tarballs in CI; `engines` accurate                                                                                    | npm still serves the old READMEs (CLI 1.4.0 has none) until the release                                                                                                        |
| VOLT-AUD-005 Assurance gaps                 | **partly closed**      | Deterministic parity fonts and 6 repeat runs (C); six-app consumer matrix with package and local themes, isolated upgrade from npm's CLI 1.4.0 (F); Node floor executed (E); stress in 3 browsers (G); MCP suites (H); OTP naming reproduced in a browser (I)                                                                                                                                                     | Manual assistive technology (28 + rows NOT TESTED); a model session over the MCP (not run); Combobox-in-Dialog and axe root causes; ng-primitives toast heap in production (G) |

## A. Quartz demo loading (VOLT-AUD-002)

`apps/web/src/app/components/demo/backend-demo.ts` swallowed a rejected `import()` and left the ng-primitives preview
on screen under a selector that said Quartz. Now:

- **State.** `data-demo-requested` (what the visitor chose), `data-demo-engine` (what is mounted), `data-demo-load`
  (`idle | loading | ready | failed`) and `data-demo-ready`. The visible label is computed from the mounted host, so it
  can say "Quartz — loading…" or "ng-primitives (Quartz could not load)", never "Quartz" over the fallback.
- **Recovery.** One automatic retry after 1.5 s; then an alert (`role="alert"`) with **Try again** (a new request) and
  **Reload page** (a full reload, for a deployment whose chunk names changed). No loop: a manual retry gets no automatic
  one. Browsers differ on whether a failed `import()` of the same URL is fetched again; the Playwright test records it
  (all three refetched on retry here), and the reload path covers the case where it is not.
- **Ownership.** `QuartzHostLoader` (root) shares one in-flight request per demo and forgets a rejected one. Each demo
  bumps a request counter on every name or engine change and on destroy, so a stale resolve or reject never mounts a
  host, overwrites a newer one or touches a destroyed component. `DemoMemory` is untouched.
- **Copy.** Six Glossa keys written in en/es/uk through the Glossa HTTP endpoint (the MCP's configured header was
  rejected with 401; the token in `.env` works): `ui.demo.engineLoading`, `engineFallback`, `engineFailed`, `retry`,
  `reload`, `gallery.cli.previewEngine`. Recipes now says, under a Quartz install command, that its preview runs on the
  default engine (the Plan 18 open item).

Tests: `backend-demo.spec.ts` (21, with the Recipes spec): loading → ready, rejection, automatic retry, manual retry
failing then succeeding, stale resolve, stale reject, demo change, destroy, a request shared by two demos, shared
families. `e2e/backend-loading.spec.ts` on the production build (`E2E_SERVER=preview`), the Quartz chunk aborted, 404,
delayed or repaired by routing only its URL: visible failure with the fallback named, retry recovery, reload recovery,
slow-chunk loading state, rapid switching (one request, one host, coherent `localStorage`), navigation during a
pending import. 54/54 with `--repeat-each=3` in Chromium, Firefox and WebKit (`specs/v2/evidence/plan-20/backend-loading.json`).

## B. Toast (VOLT-AUD-003)

Reproduced first: 8 tests in `quartz/toast/toast-queue.spec.ts` fail on the entry source (a notification past
`maxToasts` was evicted and its ref resolved). Quartz's `ToastService` takes `maxVisible`; `Infinity` falls back to its
default, so Volt passes `Number.MAX_SAFE_INTEGER`, keeps the queue in Quartz (one timer owner) and hides, per placement,
all but the newest `maxToasts` (`data-visible="false"`, `display: none`, out of the stack and of the focus handoff).
Contract now equal to the default engine: queue order, hidden notifications keep their timer, can be dismissed, are
promoted when a visible one leaves; hovering a placement pauses all of its notifications (ng-primitives pauses the
placement on `expanded`), focus pauses the focused one; dismiss-all; template and component content released (10-round
resource cycle, app destruction).

Also engine-neutral, both engines: `*-start` / `*-end` are logical in a right-to-left page; a centred stack keeps its
offsets (`margin-inline: auto`) and is `100vw` minus them at most (312 px on a 360 px screen, was 180).
`e2e/contracts/two-engine-toast.spec.ts`: 36 in Chromium, 72 in Firefox and WebKit, including "both engines promote into
the same boxes". The toast entry in `contract-exceptions.json` lost its `behaviour` classification.

## C. Deterministic parity fonts and repeat runs (VOLT-AUD-005)

The parity harness answers the docs page's Google Fonts request with the `@fontsource-variable/inter` stylesheet
(renamed to the family `Inter`) and serves its font files from `node_modules`; any other external request is aborted.
Every family records the browser version and, per engine, the Inter faces the document loaded and the computed body
family, and fails unless both engines show the same. `e2e/fonts.spec.ts` keeps production honest: the docs still link
Google Fonts and the body stack starts with Inter (annotated, not failed, when the runner cannot reach Google; 2/2 here).

Repeat runs on the production build, `--retries=0` (`specs/v2/evidence/plan-20/parity-runs.json`):

| Run        | Workers | Result | Time  | Engines with different fonts |
| ---------- | ------- | ------ | ----- | ---------------------------- |
| Chromium 1 | 2       | 44/44  | 191 s | 0                            |
| Chromium 2 | 1       | 44/44  | 410 s | 0                            |
| Chromium 3 | 2       | 44/44  | 241 s | 0                            |
| Firefox 2  | 2       | 44/44  | 328 s | 0                            |
| Firefox 3  | 1       | 44/44  | 442 s | 0                            |
| WebKit 1   | 2       | 44/44  | 224 s | 0                            |

Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2 (macOS). Firefox 1 is excluded: a contract suite run at the same time
cleaned the shared `test-results/` and its traces failed to write (six `ENOENT`, no visual difference reported); a
first Firefox 2/3 attempt died when the external drive holding the repository disconnected. Both were rerun, not
retried. Linux runs are CI's.

## D. Package documentation (VOLT-AUD-004)

- `packages/volt/README.md`: the nine-family Quartz list and "identical inputs, models and outputs" are gone. A block
  generated by `generate-backend-support.mjs` states 45 families (34 Quartz, 11 shared, listed), the Angular strict
  install per backend (Quartz on 22: `--legacy-peer-deps`, not supported) and the 41 audited differences in 18
  families, linking the full audit. "Copy and own instead" covers `volt add` and `volt theme add`.
- `cli/README.md` (new, packed): requirements, start, backends, discovery, safety (no silent overwrite, provenance,
  read-only diff), compositions, themes, versions, and the full `volt help` generated into it.
- `cli/agent/README.md`: Node, offline and network behaviour, updating and removal; its options block is generated from
  `setup-agent.js --help`.
- `cli/bin/volt`: the `npx @voltui/cli@1.5.0 diff` example is version-free. The help of a CLI documents the commands
  it implements; the README says to run `npx @voltui/cli@<version> help` for another version.
- `pnpm check:package-docs` (CI `packages` job) packs the three packages and checks the tarballs: README and LICENSE
  present, no pinned `@voltui/x@N.N.N`, no workspace import, every components specifier is an export (wildcards checked
  against the files), the backend block matches the peer ranges, every help example and README command parses with the
  packed `lib/args.js`, every agent named is accepted. A negative test (an `@1.5.0` example and `--pth`) failed it.
- Published vs candidate: npm's CLI 1.4.0 has no README and no LICENSE and shows the `@1.5.0` example; the candidate
  has both, no pinned version, and the `volt theme` commands 1.4.0 lacks.

## E. Node and Quartz

Derived from the resolved toolchain rather than assumed: `@angular/core`, `@angular/cli` and `@angular/build` 22.3
declare `^22.22.3 || ^24.15.0 || >=26.0.0` (Vite 8.4 `^20.19.0 || >=22.12.0`, wrangler `>=22.12.0`, Playwright
`>=20`), so the workspace engine is that disjoint range, not `>=22.22.0` (README and CONTRIBUTING agree). The CLI had no
`engines`; it is now `>=20.19.0`, the oldest Node it was run on. The agent keeps `>=20` (no API beyond Node 18 found).
Executed: the packed CLI and agent on Node **20.19.0** and **24.22.3** in empty projects with isolated `HOME` and npm
cache: install, init, add, theme add, diff (0, then 1 after an edit), add over the edit refused with the edit kept,
composition add, list, agent install (7 skills), doctor `--offline`, uninstall leaving no `.mcp.json`
(`specs/v2/evidence/plan-20/node-floor.log`). Earlier 20.x releases were not run.

Quartz: see VOLT-AUD-001 above. Not promoted.

## F. Consumer matrix

All against tarballs packed from this branch (`@voltui/components` 1.5.0, CLI 1.5.0, agent 0.7.0), installed with npm
in projects outside the repository.

| Configuration                                           | Engine(s)                   | Command                                        | Result                                                     |
| ------------------------------------------------------- | --------------------------- | ---------------------------------------------- | ---------------------------------------------------------- |
| package components, package theme                       | ng-primitives, Quartz       | `check-quartz-consumer.mjs 21 --theme=package` | pass, 604 browser tests (14 skipped, pre-existing reasons) |
| package components, local theme (`volt theme add all`)  | ng-primitives, Quartz       | `check-quartz-consumer.mjs 21 --theme=local`   | pass, 604 (14 skipped)                                     |
| CLI copy, local theme, no package CSS                   | ng-primitives, Quartz       | same run                                       | pass                                                       |
| mixed (package and copy in one app)                     | ng-primitives, Quartz       | both runs                                      | pass                                                       |
| package and copy, examples, 63 compositions, 2 starters | ng-primitives (+ Quartz 4d) | `pnpm check:consumer`                          | pass (Angular 21.2.0; 127 examples, 155 directives)        |
| published CLI 1.4.0 → candidate, edited copy            | ng-primitives               | `cli-upgrade.sh 1.4.0 <candidate>`             | pass, 12 checks                                            |
| npm `latest` vs source claims                           | both                        | `pnpm check:published`                         | pass (97 commands)                                         |

Upgrade (`specs/v2/evidence/plan-20/cli-upgrade.sh`, log `cli-upgrade.log`): `@voltui/cli@1.4.0` from npm, `init`, `add
button card dialog --track`, a consumer edit to Button; then the packed 1.5.0 installed over it. The candidate carries a
README and LICENSE, its help pins no version, `volt diff` exits 1 naming the edited file and changes nothing, `add` over
the edit is refused with a reason and the edit is kept, `volt theme add` (new) writes and `volt theme diff` exits 0.

Angular 21.2.27, Quartz 0.16.0 and ng-primitives 0.132.0 installed **strictly** (`strictPeerResolution: PASS`); each
app's bundle contains only its own engine (`isolation: PASS`). Angular 22 with Quartz still needs
`--legacy-peer-deps` (VOLT-AUD-001) and was not rerun here. Evidence: `specs/v2/evidence/plan-20/consumer/`.

## G. Lifecycle stress

`specs/v2/evidence/plan-20/stress.mjs` on the contracts fixture (`two-engine.html`, Vite dev server, built package),
one page per engine and scenario, one warm-up cycle, then 60 timed cycles: dropdown (click, Escape, detached), popover
(open, Escape, detached), toast (three shown, dismiss-all, all detached after the exit animation). Milliseconds per
cycle, n = 60, median / p90 (min–max):

| Scenario               | Chromium 159            | Firefox 159              | WebKit 27.2             |
| ---------------------- | ----------------------- | ------------------------ | ----------------------- |
| ng-primitives dropdown | 50.2 / 53.1 (45.8–61.4) | 38.5 / 41.4 (28.5–45.4)  | 29.4 / 30.7 (17.2–31.3) |
| Quartz dropdown        | 33.4 / 34.8 (30.0–36.5) | 48.3 / 62.9 (34.1–84.1)  | 19.9 / 20.9 (18.5–23.1) |
| ng-primitives popover  | 50.1 / 55.5 (45.4–65.4) | 30.7 / 39.1 (27.5–44.2)  | 20.7 / 30.1 (18.3–31.0) |
| Quartz popover         | 33.3 / 35.2             | 46.2 / 66.8 (36.4–110.4) | 20.1 / 21.3 (18.0–26.2) |
| ng-primitives toast    | 83.4 / 85.0 (71.8–85.9) | 69.1 / 82.0 (58.4–209.5) | 39.9 / 40.8 (38.5–41.7) |
| Quartz toast           | 100 / 102.1             | 60.3 / 78.0 (58.8–110.6) | 39.9 / 41.0 (38.3–41.7) |

Every run: no page error, no failed cycle, DOM node count back to its starting value. These are one machine's numbers
(the cycle includes Playwright's own waits), for comparing engines and runs, not a budget.

**Heap (Chromium, after forced GC).** Dropdown, popover and the Quartz toast grow sublinearly (≤ 2.2 MB after 300
cycles). The **ng-primitives toast grows linearly**: +2.3 MB after 30 cycles, +4.1 MB after 60, +16.6 MB after 300
(about 55 KB per cycle, every dismissed toast's view kept: 600 `SVGPathElement`s, 1 800 `NodeInjector`s for 300
toasts). `toast-retainers.mjs` finds the retaining path: `window.ng` → `getRootComponents` → `GENERATED_COMP_IDS` →
a `WeakMap` keyed by the `VoltToastMessage` class → `injectedIn.lView`. That is Angular's development-mode DI debug data
(`ngDevMode`, the `ng` global), not Volt or ng-primitives state; `NgpToastManager.dismiss` destroys the view.
**Not proven in production:** a production build of the fixture could not be loaded (the partially compiled package
needs the JIT compiler there), so the same measurement without `ngDevMode` was not taken. Recorded as an open question.

Plan 19's open reliability items, preserved: the Combobox-in-Dialog intermittency did not recur in
`e2e/contracts/overlay-forms.spec.ts` run 10 times in each of Chromium, Firefox and WebKit (150/150, `--retries=0`), and
the axe hang did not recur in the two Chromium consumer runs above (their `a11y-paint` suite runs axe). Neither root cause
was found; neither is marked fixed.

## H. Agent and MCP

- Agent lifecycle on the packed artifact: see E (two Node versions, isolated homes). Not exercised: an upgrade of the
  agent from npm's 0.6.1 to the candidate (the CLI upgrade is in F).
- MCP: `apps/web/src/server/tests` 92/92 (protocol, context, consumer, agent tasks, benchmark). Benchmark, unchanged
  ranker, no tuning: components dev 100 % / holdout 100 % top-1, round 2 93.8 %, late 22.2 %, **Plan 19 blind set
  60.0 % top-1, 75.0 % recall@3**; compositions blind 57.1 % / 85.7 %. Same author wrote the queries: not independent.
- No coding-agent model session was run, so there is no success rate or token figure.

## I. Accessibility

Input OTP, reproduced in a browser on both engines (`e2e/contracts/two-engine-otp-name.spec.ts`, built package,
Chromium, Firefox, WebKit). `aria-label`, `ariaLabel`, both, `aria-labelledby`: one text field, the right name, nothing
left on the host. **New defect:** a `<label for>` pointing at the OTP's `id` did not name it on either engine, because
the default `aria-label="One-time password"` always won. Fixed (a label found after render replaces the default; an id
with no label keeps it), with a shared contract test that failed on both engines first; 48/48 in three browsers.
The Plan 19 ledger's "aria-label stays on the host: open" was stale as a source statement (fixed in Plan 15), but true
of npm: `components.input-otp-naming` is `since: 1.5.0`, so 1.4.1 still has the defect.

Manual assistive technology: not available in this session. `docs/quality/manual-a11y-checklist.md` keeps every row
NOT TESTED; row 28 now names the browser evidence as automated support only and asks for the `<label for>` case.

## J. Remediation ledger (Plans 14 to 20)

Supersedes the Plan 19 table (whose Input OTP row is corrected there). "Source" is this branch; "npm" is what
`latest` serves on 2026-12-10 (components 1.4.1, CLI 1.4.0, agent 0.6.1).

| Plan | Finding                                                 | Source (this branch)                                                           | npm                  |
| ---- | ------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------- |
| 14   | Form Field parity, release fidelity                     | fixed                                                                          | fixed                |
| 14   | `aria-label` on `volt-input-otp` stays on the host      | fixed (Plan 15); `<label for>` naming fixed here                               | **open** until 1.5.0 |
| 14   | Quartz combobox `manual` mode confirms the first option | fixed (Plan 15); no recurrence                                                 | fixed                |
| 15   | Supply chain: pinned Actions, permissions               | fixed; `check:workflows` passes                                                | n/a                  |
| 16   | Intent search: unseen phrasings                         | 60.0 % top-1 / 75.0 % recall@3 on the Plan 19 blind set, unchanged             | n/a (hosted MCP)     |
| 16   | Modal Tab escape (WebKit, macOS)                        | documented, `test.fail`, upstream                                              | same                 |
| 16   | Manual assistive technology (28 rows)                   | **not tested**                                                                 | —                    |
| 17   | Controlled dialog reopen                                | fixed                                                                          | fixed                |
| 17   | Visual parity not proven                                | 44 of 45 families, deterministic fonts, 6 repeat runs in 3 browsers            | n/a                  |
| 18   | Toast hidden queue on Quartz (last adapter)             | **fixed here**                                                                 | open until 1.5.0     |
| 18   | Combobox in a Dialog, intermittent                      | not reproduced (150/150 here); root cause **not found**                        | —                    |
| 18   | axe hang, Chromium consumer suite                       | not reproduced (2 consumer runs here); root cause **not found**                | —                    |
| 20   | VOLT-AUD-001 Quartz strict install on Angular 22        | **blocked upstream** (Quartz 0.16.0 peers `^21`)                               | same                 |
| 20   | VOLT-AUD-002 silent backend-loading failure             | fixed                                                                          | site: deploy pending |
| 20   | VOLT-AUD-003 backend equivalence, Volt-owned            | fixed; 41 recorded differences (17 upstream)                                   | open until 1.5.0     |
| 20   | VOLT-AUD-004 published onboarding                       | fixed in candidate, gated by `check:package-docs`                              | open until 1.5.0     |
| 20   | VOLT-AUD-005 assurance gaps                             | executed and recorded (C, E, F, G, H, I); manual AT and model sessions not run | —                    |
| 20   | ng-primitives toast heap growth in the dev server       | **new**, traced to Angular dev-mode DI debug data; production not measured     | —                    |

## K. CI

- `parity` job: after the engine comparison, `e2e/backend-loading.spec.ts` runs in the same browser (Chromium, Firefox,
  WebKit) against the production build with `--retries=0`. `scripts/ci-scope.mjs` routes that spec to the web and parity
  jobs (test added, 32/32). `pnpm check:workflows` passes.
- `packages` job: `pnpm check:package-docs` on the three packed tarballs.
- No gate was removed, no retry added, no browser skipped. The fixture fonts make the parity job independent of Google
  Fonts; `e2e/fonts.spec.ts` keeps one check that production still asks for Inter, and annotates instead of failing
  when the runner cannot reach Google.

## Release candidate and semver

`pnpm release:bump minor` for the three packages: `@voltui/components` 1.4.1 → **1.5.0**, `@voltui/cli` 1.4.0 →
**1.5.0**, `@voltui/agent` 0.6.1 → **0.7.0** (the agent declares `dependsOn` the CLI). Plan 20's own changes are patches
(defect fixes, documentation, `engines`); the release is **minor** because the source already holds unreleased
changes the CHANGELOG already marks minor (Plan 19 "Final backend and consumer reliability", Plan 17 "Local themes",
"Reopening a controlled dialog", "Product quality and adoption"), all now under `[1.5.0]`, and
`pnpm release:readiness` asks for a minor bump of all three. No public export is removed or renamed;
`engines` on the CLI (`>=20.19.0`) is new metadata, and every Node that runs Angular 21.2+ satisfies it.

Not published and not deployed. Merging the pull request into `main` triggers the automated release workflow, which
publishes all three.

## Verification (2026-12-10, macOS, Node 22.23.1)

| Check                                                                  | Result                                                             |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm lint`                                                            | pass                                                               |
| `pnpm typecheck:all` (web, recipes) and `pnpm typecheck:storybook`     | pass                                                               |
| `pnpm test:run`                                                        | 3201 passed, 4 skipped (241 files)                                 |
| `pnpm build:lib`, `build`, `build:recipes`, `build:storybook`          | pass                                                               |
| `check:generated`, `check:ai-docs`, `check:dogfood`, `check:workflows` | pass                                                               |
| `check:licenses`, `check:package-docs`, `check:storybook`              | pass                                                               |
| `pnpm test:e2e:contracts` (Chromium, Firefox, WebKit)                  | 918 passed, 12 skipped (declared `test.skip`s), no retries locally |
| `pnpm release:readiness`                                               | nothing blocks a release                                           |

The first `test:run` failed one test: `mcp-context.spec.ts` passed the _source_ version and expected a capability the
source has to be missing, which held only while source and npm both said 1.4.1. The behaviour was right (a 1.5.0
project has the 1.5.0 capability); the test now uses fixed versions (1.4.1 without, 1.5.0 with). Not run here: Linux
browsers and the CI jobs (they run on the pull request).

## Open questions

- **Toast heap in production.** The retained views on the ng-primitives toast path hang off Angular's development-mode
  debug data in the dev server. Measure the same cycle in a production build (the fixture needs to be served as a linked
  production app, as `check-quartz-consumer` builds them) before calling it dev-only.
- **Quartz on Angular 22.** Waiting on a Quartz release whose peers admit Angular 22; until then the README table and the
  CLI say `--legacy-peer-deps`, unsupported.
- **Manual assistive technology.** 28 + rows NOT TESTED; needs a person with VoiceOver/NVDA.
- **Model sessions over the MCP.** No coding-agent run, so no success rate or token figure.
