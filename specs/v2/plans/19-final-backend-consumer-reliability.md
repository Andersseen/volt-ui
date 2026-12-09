# Plan 19 — Final backend and consumer reliability

**Entry:** `bc8e3fd8` (`main`, merge of #297).
**Branch:** `feat/final-backend-consumer-reliability`.
**Status:** **executed, with the open items listed under "Not done".** Quartz stays experimental. Nothing was
published or deployed; no manifest was bumped.

No component family and no engine was added: 45 families, 34 with a Quartz implementation, 11 shared, 63 compositions,
2 starters, as before. Every change is additive or a bug fix.

## State by workstream

| Workstream                      | State    | Delivered                                                                                                                                                                                                   | Not done                                                                                    |
| ------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A Quartz `VoltTooltipArrow`     | done     | The arrow on the Quartz entry, placed from Quartz's arrow geometry; the default arrow, which was static and in flow, placed per side; both `aria-hidden`; placements, flip and shift measured in 3 browsers | A per-arrow `padding` (Quartz reads it once per tooltip): recorded, not accepted as a no-op |
| B Dropdown Menu                 | done     | `(opened)` / `(closed)` on both entries with one event per transition; scoped focus instead of a document-wide search; Escape cancels an opening not yet run; Quartz submenu choice closes the whole menu   | —                                                                                           |
| C Quartz Toast                  | done     | One stack on both engines in six placements, RTL and 360 px; swipe; exit that waits for animations; focus handoff; F6 / Escape; six live regions from the first render; no leak when evicted unrendered     | The hidden queue past `maxToasts` (Quartz evicts): the one remaining toast adapter          |
| D1 Combobox in Dialog           | assessed | 430 further runs, 0 failures; instrumented probe kept as evidence                                                                                                                                           | Root cause not found (below)                                                                |
| D2 Chromium axe hangs           | assessed | Not reproduced: the packed-consumer matrix ran clean on Angular 22 and 21                                                                                                                                   | Root cause not found (below)                                                                |
| D3 inline `volt-button` anchors | done     | The host is `inline-flex`: overlay offsets are exact on both engines                                                                                                                                        | —                                                                                           |
| D4 upstream review              | done     | Re-read against the latest releases; one upstream defect is fixed in ng-primitives 0.132.0; five new Quartz findings recorded                                                                               | —                                                                                           |
| E consumer and theme matrix     | partial  | See "E" below                                                                                                                                                                                               | See "E" below                                                                               |
| F Recipes / Storybook           | partial  | Storybook: arrow and lifecycle stories, regenerated pages                                                                                                                                                   | The Recipes backend note: needs a Glossa key, the credential was rejected again (401)       |
| G MCP benchmark                 | done     | A new frozen blind set (33 queries), scored once, reported and not asserted                                                                                                                                 | A model session over the MCP was not run                                                    |
| H Quartz npm and stability      | assessed | 0.16.0 is still the latest; peers still `^21`. **Not promoted**                                                                                                                                             | The six criteria below                                                                      |
| I CI                            | partial  | See "I" below                                                                                                                                                                                               | Measurements on a narrow pull request need the run itself                                   |

## A. Tooltip arrow

Quartz's `TooltipDirective` exposes `tooltipArrowSize`, `tooltipArrowPadding` and `arrow()` (an `OverlayArrowGeometry`).
`VoltTooltip` now sets the size (8) and padding (4), and an effect writes the geometry as CSS custom properties and
`data-side` on the surface element found through `tooltipId()`; `volt-tooltip-arrow` reads them, so it follows the
placement, flips and shifts with the tooltip. When the geometry is unavailable it is `display: none`.

The default entry's arrow was the defect: it was in flow, so a tooltip with an arrow was 35 px tall and the arrow
pointed nowhere. It is now absolutely placed per side from `data-placement`. Measured in Chromium, both engines now agree
within 0.2 px (`specs/v2/evidence/plan-19/`). `e2e/contracts/two-engine-tooltip-arrow.spec.ts` and
`two-engine-anchor.spec.ts` together are 90 tests over three browsers (placements, flip at the edge, shift, hidden, plain
tooltip, toggled content, transient).

The exception registry is updated only for what changed: `VoltTooltipArrow` is no longer an omitted export; the arrow's
`padding` is an omitted input with its reason (Quartz reads the padding when it creates the surface, before an arrow
inside it exists).

## B. Dropdown Menu

- **Events.** The default trigger gains `(opened)` and `(closed)`; the Quartz trigger re-emits Quartz's events as Volt
  outputs. Contract (both engines, jsdom and browser): exactly one event per transition, none for a disabled trigger, none
  when the trigger is destroyed, none for a submenu. Quartz emits `closed` from `ngOnDestroy`; the wrapper forwards it
  only while the trigger is connected.
- **Scoped focus.** After a keyboard open the default trigger searched the whole document for the first visible
  `[role="menuitem"]` from a timeout. With an application menubar before the menu it **focused the menubar's item**
  (reproduced in Chromium, Firefox and WebKit). The menu now focuses its own first or last item, once per opening, from
  `afterNextRender`, only for a keyboard open of a root menu.
- **Escape.** Enter then Escape in one task left a menu that appeared later and took focus back: ng-primitives schedules
  an opening and the trigger ignored Escape until it existed. The trigger now calls `hide()` on Escape even while closed
  (it only cancels a scheduled opening); the event is kept only when a menu was open, so a dialog around a closed
  trigger still gets its Escape. Before the fix the failure showed in 1 of 40 runs at 6× CPU; after it, 40 of 40, and the
  zero-gap case in a test.
- **Submenu.** Choosing an item of a submenu whose template is declared beside the root's left the root open on Quartz
  (it links a submenu to its root through the declaring injector, and its item stops propagation). Fixed on Volt's side.

`e2e/contracts/two-engine-dropdown.spec.ts`: 66 tests per run, 330 of 330 passed over five repetitions in three browsers.

## C. Toast

Measured in Chromium before the change, three notifications at `top-end` (y of each): default `24 / 102 / 200`, no gap and
`maxToasts` ignored (five shown with a limit of three); Quartz a 14 px gap with the newest nearest the edge. After: both
`24 / 116 / 228`, width 384, in all six placements, with the same boxes at 360 px and in a right-to-left page.

Default entry: past `maxToasts` a notification is `data-visible="false"` and hidden; the configured gap separates
notifications; the swipe follows the pointer. Quartz entry: all six live regions exist from the first render (as with
ng-primitives); the list keeps insertion order with a `leaving` flag; a swipe past 45 px or 0.11 px/ms dismisses, a
shorter one snaps back, a non-dismissible one stays; an exit waits for the finite animations on the rendered root
(`data-exit`), with a fallback timer only for one that never settles; focus handed to the neighbour for a keyboard user
and back to the page otherwise; F6 into the notifications and F6 / Escape back, before an open dialog sees the Escape.

A leak found on the way: a notification shown and evicted between two renders was never on screen, so no exit released
its message and content. Showing five notifications from one click leaked two. The container now releases whatever the
service still holds that is neither live nor rendered; `toast-resources.spec.ts` failed on it first.

`e2e/contracts/two-engine-toast.spec.ts`: 96 tests per run, 288 of 288 over three repetitions. Visual parity: the
toast's three "stack of three" known differences are removed and the family passes in three browsers.

Found and not changed, because it is engine-neutral (both entries behave the same): in a right-to-left page `start` /
`end` are physical left / right; a centred stack is at most `50vw` wide (180 px at 360 px).

## D. Reliability

**D1, Combobox in a Dialog.** Not reproduced in 430 further runs: 130 scripted with the input's events and attribute
mutations logged (60 in Chromium at 6× CPU, 30 at 20×, 40 in Firefox) and 300 of the real test with eight workers in
three browsers. Together with Plan 18's 315 passes, the only failures on record are 2 of the first 655 runs of Plan 18,
whose output was not captured. `e2e/contracts/overlay-forms.spec.ts` already fails on the line that says whether the
key or the commit was lost; `specs/v2/evidence/plan-19/combobox-dialog-probe.mjs` logs what the input saw and is the
next step if it returns. Root cause: **not found**. Keyboard handling is ng-primitives'.

**D2, axe hangs.** The packed-consumer matrix, which includes the axe scans, ran clean on Angular 22 (604 passed, 14
skipped, 1.9 min) and Angular 21 (see Verification). Plan 18 saw four Chromium tests use their 30 s once, with
ng-primitives consumers among them. Not reproduced; a longer timeout was not added. Root cause: **not found**; the
hypothesis worth testing first is hydration still running under load when the first click lands, not axe itself.

**D3, anchors.** A `volt-button` host was an inline box with a 17 px line box inside its own button, so a tooltip, menu
or popover sat 1 to 5 px off its offset on both engines (host line box; overlay gap measured −1 and −5 px). The host is
`inline-flex` inside `@layer components` (a consumer class still wins). After: exactly the configured +8 / +4 px on both
engines, and the button's bottom edge did not move (`e2e/contracts/two-engine-anchor.spec.ts`).

**D4, upstream.** See `docs/headless-backends.md`, "Upstream limitations". Quartz 0.16.0 and ng-primitives 0.132.0 are the
latest releases. Items 1 to 4 reproduce as written. ng-primitives' accordion-with-SSR defect (0.131.2) is **fixed in
0.132.0** (`fromMutationObserver` now guards `MutationObserver`). New items 5 to 9: submenu linked through the declaring
injector, `stopPropagation` in the item, `closed` from `ngOnDestroy`, `maxVisible` eviction, arrow padding read once.

## E. Consumer and theme matrix

The packed-tarball matrix (`scripts/check-quartz-consumer.mjs`, outside the repository, strict AOT, zoneless,
prerendered and hydrated, three browsers) already crosses backend × distribution: ng-primitives and Quartz, each as the
package and as a CLI copy, plus one mixed app per engine that uses both namespaces. `scripts/check-consumer.mjs` covers
the CLI-only and copy-only (local components **and** local theme) applications and the full catalog. Plan 19 ran them
unchanged on the current branch; see Verification for the results.

Not done: a new automated scenario for the theme dimension of every cell of the six-way matrix (package or local
theme × each of the four component configurations) and a new CLI upgrade scenario. The existing checks prove the two
corners (package components with the package theme; copied components with a local theme). Recorded here and in the
ledger, not claimed.

## F. Recipes and Storybook

Storybook: a tooltip-with-arrow story and a dropdown lifecycle-events story, pages regenerated, `check:storybook` and
`typecheck:storybook` green. The usage snippet for the tooltip nested a `<button>` in a `<button>`; it is fixed and shows
the arrow. Recipes: the previews' backend note needs a new Glossa key and the Glossa credential is rejected (HTTP 401
`AUTH_HEADER_REJECTED`); no local copy was added (`AGENTS.md`, "Site copy and translations"). The missing key is listed
under "Not done".

## G. MCP benchmark

A new set, frozen 2026-12-09, written from the catalogue's component and composition names without reading the ranker's
vocabulary or the earlier sets, and scored once: 24 component queries (20 answerable, 4 unsupported) and 9 compositions
(7 and 2). Reported, never asserted, never tuned against (a test keeps it distinct from the earlier sets and fixed in
size).

| Set                         | Top-1  | Recall@3 | MRR   | False positives |
| --------------------------- | ------ | -------- | ----- | --------------- |
| Components, Plan 19 blind   | 60.0 % | 75.0 %   | 0.750 | 0 of 4          |
| Compositions, Plan 19 blind | 57.1 % | 85.7 %   | 0.690 | 0 of 2          |
| Components, Plan 16 round 2 | 22.2 % | 22.2 %   | —     | 0 of 4          |

The misses are a spinner, an empty state, a popover, a toolbar, a resizable pane, an alert, a separator and a card, found
for a description that does not use the catalogue's word. Same author as the vocabulary: still not independent, and no
model session over the MCP was run.

## H. Quartz

`@quartz-headless/core` and `primitives` 0.16.0 are the latest on npm (peers `^21`); no release admits Angular 22.
**Not promoted.** Criteria still open: (1) a Quartz release whose peers include Angular 22; (2) a manual
assistive-technology pass of the overlay and composite families (not performed); (3) the one toast adapter (hidden queue
past `maxToasts`); (4) the parity job green on `main` in three browsers over consecutive full runs; (5) an upstream
statement of API stability (0.x); (6) the engine-neutral toast findings above decided.

## I. CI

A change under `lib/quartz`, `e2e/contracts` or `e2e/consumer` already selects `contracts` (and `consumer`, `web`,
`parity` for Quartz); the new `two-engine-*` specs are excluded from the external Angular-compat run, which installs no
Quartz. A library change selects every job. Not measured here: wall time on a narrow pull request, which needs the run.

## Semver

No manifest bumped. Pending candidates: `@voltui/components` **1.5.0** (additive: `VoltTooltipArrow` on the Quartz entry,
`(opened)` / `(closed)` on the default dropdown trigger; fixes: button host, default arrow, toast stack and focus),
`@voltui/cli` **1.5.0** (copied source of the same), `@voltui/agent` **0.7.0** unchanged. npm serves 1.4.1 / 1.4.0 / 0.6.1.
Visible changes: a default toast stack with a gap and a limit (it was none and ignored); the default tooltip arrow is
positioned (it was not); a keyboard-opened menu focuses its own first item.

## Verification

_Filled in at the end of the run._

## Audit remediation ledger (Plans 14 to 19)

_Filled in at the end of the run._
