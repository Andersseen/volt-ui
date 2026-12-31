# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.12.1] - 2026-12-31

### Quartz 0.22 and readable toasts (`@voltui/components`, patch; `@voltui/cli`, patch)

- **Changed (Quartz entry): the optional peers accept Quartz Headless 0.22** (`^0.20.0 || ^0.21.0 || ^0.22.0`), and the CLI
  installs `^0.22.0` with `--base=quartz`. Quartz 0.22 keeps the focus inside a dialog, popover or menu when the focused
  element is removed, and its default Combobox filter ignores accents. No Volt API changes.
- **Fixed (both entries): the page's text showed through success, error, warning and info toasts.** Their 10% tint now lies on
  the theme's background colour. The tint, borders and API do not change.

## [1.12.0] - 2026-12-30

### Component styles survive hydration (`@voltui/components`, minor; `@voltui/cli`, minor)

- **Fixed (both entries, every component that styles its own element): styles lost while a server-rendered page hydrates.**
  `<a voltButton class="w-full">` or `<volt-card class="p-2">` lost its background, padding and height until Angular's next
  change detection, up to a second on a slow phone. The server now repeats the component's classes in a `data-volt-class`
  attribute and hydration puts them back at once and removes it. Only elements with a static `class` carry it (about 1 to 3%
  more compressed HTML on voltui.dev). Nothing changes without server rendering, and no public API changes.
- **Upgrade note (copied source):** components import a new shared file, `host-classes.ts`; `volt add` copies it.
- **Select (both entries): a development warning when the trigger shows a value instead of its label.** `value="es"` with an
  option that reads "España" leaves "es" in the trigger; the console now names both and points to `displayWith`. One message
  per select, none in production, and nothing it renders changes.
- **Upgrade note (copied source):** Select imports a new shared file, `select-label-warning.ts`; `volt add select` copies it.
- **Recipes: the contact block shows its placeholder and the label of the chosen topic** instead of a blank and the value.
- **Recipes, as `volt composition add` installs them: no photos from another site.** Hero Rail, Swap Story and Gallery Tabs
  bring their own drawings in a data file beside the block, and each block has its own sample copy.

## [1.11.0] - 2026-12-24

### First hour, typed callbacks and Quartz 0.21 (`@voltui/components`, minor; `@voltui/cli`, minor)

- **CLI: `volt init` and `volt add` say when no stylesheet loads a Volt theme,** with the command and the exact `@import` line.
  Your files are not edited and the exit status does not change.
- **CLI: `volt composition add` and `volt starter add` do the same,** also for a missing Tailwind CSS v4, and finish with the
  `import` and the tag that show what was added (`usage` in `--json`). The Tailwind advice now fits the project: the PostCSS
  plugin and `.postcssrc.json` for the Angular CLI, the Vite plugin for a project with its own Vite config, and your package
  manager's command.
- **Docs:** the README's copy-and-own example renders a styled button. CI now rejects a published example with an unused
  component import (NG8113).
- **Select, Combobox and `volt-virtual-options` take callbacks typed with your own item (both entries).**
  `[itemLabel]="label"` with `label = (country: Country) => country.name` compiles without a conversion, and so do
  `displayWith`, `compareWith`, `itemDisabled` and `trackByFn`. The type comes from what you bind; `value` stays `unknown`,
  and code written with `unknown` parameters keeps compiling.
- **Upgrade note (copied source):** the shared file `virtual-options.ts` changed. Adding a component that needs it to a
  project copied with an older CLI stops and names the file; if you have not edited it, `--force` loses nothing.
- **Site:** voltui.dev and Recipes render from cached translations instead of asking Glossa on every visit, and stay up when
  Glossa does not answer.
- **Docs:** one public component count, **44**, derived from the gallery, which now lists Sidebar. The roadmap marks what
  already shipped with its release and renders its links. The README says which accessibility checks run and that no
  screen-reader session has been done; the troubleshooting guide only names commands that exist.
- **Fix (both entries): `volt-sidebar-content` fills the sidebar.** The footer sits at the bottom instead of right under the
  links, and a list longer than the sidebar scrolls between the header and the footer instead of pushing the footer out.
- **Quartz entry: `@quartz-headless/*` 0.21 is accepted** beside 0.20, and the CLI installs 0.21.
- **Examples:** Select's shows the text of its initial value (`displayWith`) and has an accessible name; Table's scrolls in a
  region the keyboard can reach instead of widening a phone screen. Button's says why `class` on `<volt-button>` counts
  twice and recommends `<button voltButton>`; the behaviour is unchanged in 1.x and noted for 2.0.

## [1.10.0] - 2026-12-23

### Production hardening (`@voltui/components`, minor; `@voltui/cli`, minor)

- **Fix (both entries): a form control that is replaced takes over its field.** Binding another `FormControl` to a mounted
  component now updates the value, disabled state, validation and descriptions.
- **Fix (both entries): a virtualized Select or Combobox stays bounded whatever rows are disabled.** A long run of disabled
  rows no longer mounts the whole list, and Home, End and arrows reach enabled rows that are not mounted. The Quartz Combobox
  opens at the selected option, as the default entry does.
- **Fix (both entries): Pagination works with a page outside the collection.** It shows the nearest page and never rewrites
  your model. Keyboard focus moves to the current page when Next or Previous disables itself; `pageCount` takes an attribute.
- **Fix (default entry):** `showDelay`, `hideDelay` and `cooldown` accept numeric attributes on every trigger.
- **Fix:** using both entries in one application no longer duplicates the ten families that need no headless engine (Alert,
  Badge, Breadcrumbs, Card, Empty State, Resizable, Separator, Skeleton, Spinner, Table). They compile once, in the new internal
  entry `@voltui/components/shared`; import from the entries you already use.
- **CLI: `volt add --install` installs the Angular packages a copied component imports,** at your project's Angular major.
- **Install commands name the CDK major** (`@angular/cdk@21` on Angular 21). Without it npm stops with ERESOLVE.
- **Quartz is reported as experimental everywhere,** the MCP server included: 1.9.0 answered `stable` there.
- **Docs and Recipes:** every hand-written example compiles against the published package; Swap Story no longer throws, and
  the Recipes search no longer loses characters.
- **Upgrade note (default entry):** `volt-form-field` no longer hosts ng-primitives' `NgpFormField`. Code that injected
  `NgpFormField` or used `exportAs: 'ngpFormField'` on it must read Volt's own API.
- **Upgrade note (copied source):** the shared files `form-control-state.ts`, `virtual-options.ts`, `quartz-ids.ts` and
  `ngp-thumb-field.ts` changed. Adding a component that needs one to a project copied with an older CLI stops and names the
  file; if you have not edited it, `--force` loses nothing.
- **Known limitations:** Quartz stays experimental: quartz#92 (Escape in a hover-opened menu inside a Dialog) is open. In
  an editable Combobox, Quartz needs Ctrl+Home and Ctrl+End. No screen-reader session has been run on either backend.
- New documents: `docs/quartz-upstream-requirements.md` and `docs/v2-quartz-readiness.md` (verdict: not ready).

### AI and agent integration (`@voltui/agent`, patch)

- The skills give install commands with the CDK major and describe Quartz as experimental.

## [1.9.0] - 2026-12-23

### Native overlay activation and interaction parity (`@voltui/components`, minor; `@voltui/cli`, minor)

- **Quartz entry: `[voltPopover]` takes `showDelay` / `hideDelay`; `[voltDropdownMenu]` takes `showDelay`,
  `hideDelay` and `triggers`,** scheduled by Quartz itself. Defaults are unchanged. The keyboard cannot be switched off
  there, so `enter` and `arrowkey` have no effect and a list without `click`, `hover` or `focus` also opens on click.
  See "Delays and triggers" in `docs/headless-backends.md` for how the two engines differ.
- **Upgrade note (Quartz):** the optional peers are now `@quartz-headless/core` and `@quartz-headless/primitives`
  `^0.20.0`.
- **Fix (default entry): a toast that was persistent from the start stays persistent** after keyboard focus enters and
  leaves it.
- **Known limitation (Quartz):** Escape on a hover-opened menu inside a modal Dialog, with focus elsewhere in the
  dialog, closes the menu and the dialog.

### AI and agent integration (`@voltui/agent`, patch)

- The prompt reference, agent skills and MCP server describe both headless backends (ng-primitives by default, Quartz
  opt-in) and both distributions. The MCP's generate prompt takes `mode` and `backend`, and `get_project_info` lists
  the backends. Quartz answers report `status: "stable"`.
- `VOLT_UI_PROMPT.md` was rewritten; `pnpm check:examples` now compiles its code.
- Fixed: VS Code snippets (Badge variants, Select label placement) and the manual MCP config shown on voltui.dev.
- The AI pages show the two backends; the MCP page lists tools, resources, prompts and example prompts.

## [1.8.0] - 2026-12-18

### Composite controls and form reliability (`@voltui/components`, minor; `@voltui/cli`, minor)

- **Fix (default entry): a notification that holds keyboard focus no longer expires.** `volt-toast` stops its
  auto-dismiss timer while focus is inside it (WCAG 2.2.1) and restarts it, for the full duration, when focus leaves.
  ng-primitives paused on hover and swipe only; the Quartz entry already paused on focus.
- Two-engine Combobox contract (30 tests) and two Toast cases (stacking, focus hold) in the shared contracts.
- The Firefox admin failure of run 50317633053 was a press on a list being replaced under the pointer (not a library
  defect); its test now waits for the settled list and a regression pins the behaviour on both engines.

## [1.7.0] - 2026-12-18

### Production reliability and accessibility (`@voltui/components`, minor; `@voltui/cli`, minor)

**Behaviour change (default entry).** `VoltDialogRef.closed` and `volt-dialog-root`'s `(closed)` now arrive after the
exit animation, once the dialog has left the page and focus has been restored, as on the Quartz entry. Code that moved
focus in `(closed)` no longer has it taken back; code that relied on the earlier timing runs slightly later. The
`(closed)` output of the `[voltDialog]` and `[voltDrawer]` triggers is unchanged.

**Upgrade note (copied source).** `virtual-options.ts`, shared by the virtualized lists, changed. Adding a component
that needs it to a project copied with 1.6.0 stops and names the file; if you have not edited it, `--force` loses nothing.

- **Modals in Safari** (both engines): Option+Tab no longer leaves an open Dialog or Drawer. The Quartz triggers return
  focus to a button that was clicked.
- **Select:** the first opening flips to the side that has room. A virtualized Quartz Select answers the keyboard every
  time it opens, not only the first, and Escape no longer closes the Dialog or Drawer around it.
- **Navigation Menu:** dismissing it cancels a pending hover, so it no longer reopens by itself.
- **Virtualized Combobox** (both engines): each option states its position and the size of the set.
- **Copied source** (`@voltui/cli`): Dialog and Drawer are copied with the shared file they import, and compile.
- **Recipes:** the settings form picks a time zone from a virtualized Select.
- **Tooltip** (default entry): the content is hoverable. The pointer can move from the trigger onto the tooltip without it
  closing (WCAG 1.4.13), as on the Quartz entry; `volt-tooltip` still closes on Escape and when focus leaves. No new input.
- **Quartz 0.19.0 evidence:** a two-engine tooltip accessibility contract (focus, description link, hover bridge, Escape,
  reopening, teardown). The consumer check no longer reports strict peer resolution for a candidate install that overrides
  the peer ranges. Quartz remains experimental (stage 1); manual and native screen-reader passes are not performed.

### Known limitations (no package)

- Quartz Headless stays experimental and ng-primitives the default. Readiness by dimension, and what each promotion
  stage needs: `docs/headless-backends.md`. No assistive-technology session has been run.

## [1.6.0] - 2026-12-12

### Quartz native integration (`@voltui/components`, minor; `@voltui/cli`, minor; `@voltui/agent`, patch)

**Upgrade note (Quartz entry only).** The optional peers of `@voltui/components/quartz` are now
`@quartz-headless/core` and `@quartz-headless/primitives` `^0.17.0`: update both with the package. Quartz 0.17 declares
Angular `^21.2.0 || ^22.0.0`, so Angular 22 installs without `--legacy-peer-deps`. Applications that use only
`@voltui/components` are unaffected.

- **Long lists, both engines (opt-in).** `virtual` / `itemSize` on `volt-combobox`, and `volt-virtual-options` inside
  `volt-select-content` with `[index]` on each item: only the rows on screen are mounted (10,000 options verified in
  Chromium, Firefox and WebKit). Fixed row height, unique values, loaded records; no groups, variable heights or remote
  pagination. `volt-combobox` also gains `itemDisabled`.
- **Overlay options on the Quartz entry.** `offset`, `flip`, `shift`, `container`, `scrollBehavior` on Tooltip, Popover
  and Dropdown Menu triggers, `anchor` on Popover, `placement` / `offset` on the submenu trigger, `container` / `flip`
  on Select and Combobox, and arrow `padding`: names the default entry already had.
- **Quartz behaviour.** The toast queue past `maxToasts` is now Quartz's (`retain-newest`); Volt's own queue, its
  Combobox highlight workaround and its separate id service are gone. Following Quartz 0.17: a tooltip with no
  `scrollBehavior` bound hides on scroll.

### Known limitations (no package)

- Quartz Headless stays experimental. A Quartz Combobox still needs Volt to shift its popup to the field and to restore
  typed text, and a submenu declared beside its root menu needs Volt's close handling
  (`docs/headless-backends.md`). No assistive-technology session has been run.

## [1.5.1] - 2026-12-11

### Production reliability (`@voltui/components`, patch; `@voltui/cli`, patch: copied source)

- **Drawer** (VOLT-AUD-001): a drawer's content scrolls instead of pushing its form past the viewport
  (`overflow-y-auto overscroll-contain`), and on ng-primitives a field that receives focus scrolls into view; the
  Combobox input can shrink (`min-w-0`), so a combobox in a narrow drawer no longer widens it. Proved at 320–1280 px in
  Chromium, Firefox and WebKit on both engines (`e2e/contracts/two-engine-drawer-reflow.spec.ts`). Both engines scroll a
  control that the keyboard reaches while only partly visible fully into view (the Quartz drawer did not).
- **Combobox** (ng-primitives engine): focus opens the list asynchronously, and tabbing past the field before it had
  opened left it open (with `aria-expanded="true"`) beside the next focused control, so the next Escape closed that
  stray list instead of the surrounding dialog or drawer. The list now closes when focus has already moved on.
- **Toast** (ng-primitives engine): a dismissed toast no longer stays in memory until its auto-dismiss duration has
  elapsed. ng-primitives 0.132 never stops the timer it starts; `volt-toast` now stops it when it leaves. Measured in a
  production build: +11.7 MB → +0.81 MB over 300 show-three/dismiss-all cycles (Quartz: +0.93 MB).

### Site and MCP (deployed, no package)

- `get_usage_example` takes the installed version into account: for `@voltui/components` older than a capability the
  example needs (the Input OTP naming of 1.5.0), it withholds that example and says what to use instead
  (`versionGate`) (VOLT-AUD-008).
- `find_components` reads "no", "not" and "without" in a query, and maps "async" and "pane"; a new 21-query held-out set
  is reported beside the audit's queries (VOLT-AUD-009).
- Recipes says which engine a live preview runs on (VOLT-AUD-006); the Drawer page documents its layout; the scroll
  reveal animation no longer throws `commitStyles` errors across locale and route changes (angular-movement 1.7,
  VOLT-AUD-014); `docs/headless-backends.md` lists, compiled, what changes when switching to Quartz (VOLT-AUD-010);
  COMPONENT_STATUS says how families are counted (VOLT-AUD-011).

### Verification and CI (repository only, no package)

- Browser jobs pin `ubuntu-24.04`, the Playwright cache is keyed on the browser revision and each suite writes its own
  output (VOLT-AUD-004, -007); Storybook runs axe on every story it renders (VOLT-AUD-013); a recipe's timer test no
  longer depends on the machine's motion setting (VOLT-AUD-016); build-time advisories reduced from 31 to 25 with
  scoped overrides (VOLT-AUD-015); `pnpm check:backend-migration`; `release:readiness` counts the component source the
  CLI registry carries.

### Known limitations (no package)

- Quartz Headless 0.16.0 still declares Angular 21 peers only: `@voltui/components/quartz` stays Angular 21.2+
  (VOLT-AUD-003). No assistive-technology session has been run (VOLT-AUD-012, rows 29–31 added, NOT TESTED).

## [1.5.0] - 2026-12-10

### Release trust and production assurance (`@voltui/components`, patch; `@voltui/cli`, patch; `@voltui/agent`, patch)

`specs/archive/v2/20-release-trust-production-assurance.md`. No component family, engine or public export is added.

- Fixed: on Quartz, a notification past `maxToasts` is kept and hidden, as on the default backend, instead of evicted;
  it is promoted when a visible one leaves and its timer keeps running. Hovering a placement pauses every notification
  in it, hidden ones included; focus pauses the focused one. The last toast difference between the engines is gone.
- Fixed: in a right-to-left document `*-start` and `*-end` toast placements are logical on both engines (start is the
  right edge); a centred placement keeps its offsets and is never wider than the viewport minus them.
- Fixed: a `<label for>` that reaches `volt-input-otp`'s `id` names its input on both engines; the default name
  "One-time password" no longer overrides it. An `id` with no label keeps the default.
- CLI: the packed tarball has a README and a LICENSE (1.4.0 had neither); `volt help` no longer pins a future version in
  its example; `engines.node` is `>=20.19.0`, proven by installing and running the packed CLI on Node 20.19.0.
- Components and agent: the npm READMEs are accurate for the version they ship: the backend coverage, the Angular strict
  install table and the API differences are generated from the source; the agent's options are generated from its help.
- Site (deployed, no package): a Quartz demo that cannot load says so, retries once, and offers "Try again" and "Reload";
  the engine label never names an engine that is not mounted. Recipes says a preview runs on the default engine when
  the install command uses Quartz.
- Verification (repository only): `pnpm check:package-docs` packs the three packages and checks every README and help
  example against what the tarball actually exports and parses; the visual-parity harness serves Inter from a pinned
  package and asserts which font each capture used; `check-quartz-consumer --theme=local` adds the theme dimension to
  the consumer matrix; `e2e/contracts/two-engine-otp-name.spec.ts` reads the OTP name from the accessibility tree.

### Final backend and consumer reliability (`@voltui/components`, minor; `@voltui/cli`, minor: copied source)

`specs/archive/v2/19-final-backend-consumer-reliability.md`.

- Added: `VoltTooltipArrow` on the Quartz entry, placed from Quartz's arrow geometry and following the tooltip's
  placement, flip and shift. Its `padding` input is not carried over (recorded in `contract-exceptions.json`).
- Added: `(opened)` and `(closed)` on the default dropdown trigger, matching the Quartz one: one event per transition,
  none for a disabled trigger, a submenu or a destroyed trigger.
- Fixed: the default tooltip arrow was in flow (a 35 px tall tooltip) and is now placed per side; both arrows are
  `aria-hidden`.
- Fixed: a `volt-button` host is `inline-flex`, so a tooltip, menu or popover anchored to it sits exactly at its offset on
  both backends (it was 1 to 5 px off).
- Fixed: after a keyboard open the default dropdown focused the first visible menu item **in the document** (an
  application menubar's item before the menu); the menu now focuses its own first or last item. Escape on the trigger
  cancels an opening not yet run, so Enter then Escape never leaves a menu that appears later. On Quartz, choosing an
  item of a submenu closes the whole menu wherever the submenu template is declared.
- Fixed: the default toast stack applies the configured `gap` and hides notifications past `maxToasts`; swipe follows
  the pointer. The Quartz stack is laid out like it in all six placements (right-to-left and 360 px too) and gains swipe,
  an exit that waits for animations, focus handoff, F6 / Escape and six live regions from the first render. A Quartz
  notification shown and evicted between two renders no longer leaks its message and content.
- Remaining Quartz toast difference: a notification past `maxToasts` is evicted where the default backend keeps it hidden.
- Verification (repository only): `e2e/contracts/two-engine-{anchor,tooltip-arrow,dropdown,toast}.spec.ts` in three
  browsers; the toast's visual-parity known differences are removed; a new frozen blind MCP benchmark set, reported and
  not asserted (components 60.0 % top-1, compositions 57.1 %).

### Backend parity (`@voltui/components`, patch; `@voltui/cli`, patch: copied source)

`specs/archive/v2/18-dual-backend-production-parity.md`.

- Fixed, found by comparing the two backends in one browser: a Quartz tooltip no longer wraps a short label; the
  popover's declared offset is 4 in both backends (the default one always rendered 4; **Quartz rendered 8**); the Quartz
  combobox popup lines up with the field and keeps typed text that stops matching the selection; the active select
  option is painted on the default backend too; a keyboard-focused dropdown item is visible, and after opening a
  dropdown with the pointer the first arrow key enters the list; the Quartz toast stack is as wide as its content.
- `lib/quartz/contract-exceptions.json` records and classifies every API difference between the entry points (inputs,
  outputs and accepted types as well as exports); the build fails on one that is not recorded.
- Quartz stays experimental. `docs/headless-backends.md` lists the six criteria left.

### Backend-aware site, Theme Studio and MCP (deployed, no package)

- voltui.dev: the homepage presents the two backends and the two distributions; every live demo runs on the selected
  backend and names the engine on screen; the API reference shows the selected entry point's own API.
- Theme Studio exports the TypeScript for the chosen distribution (package names, or the copied `ui/theme`).
- MCP `generate_cli_command`: `theme-list`, `theme-info`, `theme-add`, `theme-diff`, version-aware; one theme serves
  both backends, so there is no `--base`.
- Storybook's backend page states the generated coverage and that its canvases run on ng-primitives.

### Verification (repository only, no package)

- `pnpm test:e2e:parity` and `pnpm check:visual-parity`: 44 of 45 families compared engine against engine in three
  browsers; a CI job reuses the docs build. Controlled dialog reopening is proven in three browsers on both backends.

### Local themes: copy-and-own without the components package (`@voltui/cli`, minor; `@voltui/agent`, minor: skills)

`specs/archive/v2/17-first-class-dual-backend.md`.

- `volt theme list|info|add|diff`: the theme CSS as consumer-owned files, derived from the package's theme sources,
  with the same conflict, rollback and provenance rules as `volt add`. `init` and `add` are unchanged.

### Backend and distribution on voltui.dev (deployed, no package)

- Component pages select headless backend and distribution (persisted, shareable as `?backend=` / `?mode=`); the source
  section shows the library files or what `volt add` writes for that selection. Live demos still run ng-primitives and
  say so.

### CI (repository only, no package)

- Pull requests run the jobs their changed paths can affect; the aggregate check fails closed; Contract Evidence is
  manual only. `main`, weekly and manual runs are unchanged.

### Reopening a controlled dialog (`@voltui/components`, minor; `@voltui/cli`, minor: copied source)

- Fixed (both backends): a `(closed)` handler that set `voltDialogRoot`'s `open` back to `true` left `open` true with
  no dialog. Added `reopen()` for the same request made from `(openChange)`.

### Product quality and adoption (`@voltui/agent`, minor)

`specs/archive/v2/16-product-quality-intelligent-adoption.md`.

Release candidates: `@voltui/components` 1.5.0, `@voltui/cli` 1.5.0, `@voltui/agent` 0.7.0. No manifest bumped.

- MCP (deployed, no package): deterministic, explainable ranking with confidence; `backend` on component, example and
  command tools; empty answers for capabilities Volt lacks. See the plan for the benchmark and its limits.
- `@voltui/agent` (minor): the component catalog is a reference file the selection skill reads only when needed.
- Docs: corrected Quartz coverage and copy-mode CSS requirement; examples are compiled in CI.
- Recipes: invented figures and quotes are labelled; header and install rows fit narrow screens.

### Upgrade diagnostics (`@voltui/cli`, minor)

- A refused `volt add` names the files you have not edited since an earlier CLI copied them (tracked projects) and the
  read-only `volt diff` to run. What gets written is unchanged.

### Closing a toast or drawer from the keyboard (`@voltui/components`, patch; `@voltui/cli`, patch: copied source)

- Fixed (both backends): Enter on `volt-toast-close` closed the toast, focus returned to the button that had opened it,
  and the same Enter activated that button, so a new toast appeared (reproduced in Firefox and Chromium). The close
  controls of Toast and Drawer now cancel the key's default action.

### Combobox and Input OTP fixes (`@voltui/components`, minor; `@voltui/cli`, minor: copied source)

- Fixed (Quartz `volt-combobox`): an arrow pressed before Quartz's deferred "highlight the first option" ran was
  undone, so Enter could commit the first option instead of the highlighted one.
- Fixed (both backends): `aria-label` on `volt-input-otp` stayed on the host and the input was named "One-time
  password". It now names the one real input; `ariaLabel` keeps precedence.
- Additive (both backends): `aria-labelledby`, `aria-describedby` and `id` on `volt-input-otp` reach the input, and an
  invalid touched form control sets `aria-invalid` on it. The `ariaLabel` input now defaults to `''` (the name used
  when nothing is given is unchanged).

### Production readiness (repository and sites only, no package)

`specs/archive/v2/15-production-readiness-supply-chain.md`.

- CI builds and tests both apps from committed catalog snapshots; deployments must read live Glossa.
- Every external GitHub Action is pinned to a commit SHA, and `pnpm check:workflows` enforces the pipeline's trust
  boundaries.
- voltui.dev: the bare `/docs` no longer renders an empty page in Firefox.
- Compatible transitive updates of development tooling (`ws`, `terser`, `node-forge`, `cross-spawn`, `tar`).

`specs/archive/v2/14-consumer-integrity-release-fidelity.md`. Not published; no manifest bumped.

### Package and CLI copy no longer share ids (`@voltui/cli`, minor)

- Copied components generate `ui-*` ids (`ui-input-1`); the package keeps `volt-*`. An application using both rendered
  `volt-input-1` twice, so a label could focus the other distribution's control. One canonical rule
  (`copyIdPrefixes` in `packages/shared/lib/distribution.ts`) is used by the CLI and the websites.
  `TRANSFORM_VERSION` is 3, so `volt diff` reports that a difference may come from the transform. Re-copy
  (or edit the prefix) to get it in existing copies; explicit ids are untouched.
- The CLI tarball ships `LICENSE`.

### Form Field and id fixes (`@voltui/components`, minor)

- Quartz `volt-radio-group`, `volt-slider`, `volt-range-slider` and `volt-combobox` register with `volt-form-field`.
- Both backends: the field now names the element that is the control. Slider and Range Slider thumbs carry the
  label and descriptions (before, ng-primitives named a non-focusable host); range thumbs are
  "<label> <ariaLabelLow>" (`Minimum` / `Maximum` by default inside a field).
- Both backends: a label click focuses a radio without selecting it, and focuses a Combobox input without opening
  its list.
- Additive on both backends: `aria-describedby` on `volt-radio-group`, `volt-slider`, `volt-range-slider` and
  `volt-combobox`.
- Fixed: module-level or realm-scoped id counters in Combobox (input, button, dropdown), Radio Item label, Table
  Caption and the Quartz dialog service drifted between server requests. Generated ids are now counted per
  application (`volt-table-caption-1` where it started at `-0`; a new `volt-slider-thumb-1`).
- The package ships `LICENSE`.

### Release integrity (repository only, no package)

- The Release workflow also rebuilds the sites when the deployed MCP's published versions differ from npm, not only
  when that run published (`scripts/check-site-freshness.mjs`).
- `pnpm check:licenses` packs the three packages and inspects their `LICENSE`.

### Known limitations (no package)

- Quartz 0.16.0 (latest on 2026-12-03) declares `@angular/*` `^21.0.0`: Angular 22 still needs `--legacy-peer-deps`.
- ng-primitives numbers its own parts (`ngp-*` ids) with a realm-scoped counter that cannot be replaced, so those
  ids differ between server requests on the default backend.

## [1.4.1] - 2026-12-03

Published to npm on 2026-12-03 together with `@voltui/cli` 1.4.0 and `@voltui/agent` 0.6.1. It also carries the
content first prepared as 1.4.0 and 1.4.1 on 2026-11-02 and 2026-11-16, which had not reached npm then.

### Quartz Checkbox, Switch and Select join the Form Field (`@voltui/components` minor)

`specs/archive/v2/13-quartz-form-field-integration.md`. Released in `@voltui/components` 1.4.1; `@voltui/cli` 1.4.0 carries
the same sources (no CLI source change); `@voltui/agent` was unchanged.

- Quartz `volt-checkbox`, `volt-switch` and `volt-select` register with `volt-form-field`: label `for` /
  `aria-labelledby`, label click, hints and errors, `aria-invalid` and the Forms status `data-*` hooks. `htmlFor` /
  `aria-label` are no longer needed inside a field.
- Additive on both backends: `aria-describedby` on `volt-checkbox`, `volt-switch` and `volt-select`, merged with the
  field's descriptions.
- Fixed (both backends): `volt-switch` numbered its ids with a module-level counter, so server renders drifted between
  requests and from the browser. Fixed (default backend): `volt-textarea` had the same defect. Generated ids are now
  `volt-switch-N` / `volt-textarea-N` counted per application (the default textarea started at `-0` before).

### Quartz covers every component family (`@voltui/components` minor, `@voltui/cli` minor)

`specs/archive/v2/12-complete-headless-backend-coverage.md`. Released in `@voltui/components` 1.4.1 and
`@voltui/cli` 1.4.0; `@voltui/agent` source was unchanged.

- `@voltui/components/quartz` adds Quartz implementations of **Toolbar, Autofill, Range Slider, Input OTP, File Upload /
  Dropzone, Drawer, Popover, Toast and Date Picker / Date Range Picker**, on Quartz 0.16.0 only. Backend support is now
  45 families: 34 with a Quartz implementation, 11 shared, **0 ng-primitives only**. Same selectors, inputs, outputs and
  Tailwind classes as the default; the Volt `ControlValueAccessor`s are kept (no Quartz Forms adapters).
- Differences are recorded in `contract-exceptions.json`: Toast has no swipe, drops the oldest toast past `maxToasts` and
  has no exit animation; Autofill emits no initial `false`; the Date Picker uses `*voltDatePickerRowRender` /
  `*voltDatePickerCellRender` and emits dates at 12:00; the Popover arrow size is fixed.
- Engine-free pieces shared by both entries: toast types and the Date Picker `firstDayOfWeek` type are extracted, with
  the default entry re-exporting them unchanged.
- Shared contracts run against both engines: controls (62 tests), overlays (24) and dates / file upload (22).
  `check:quartz-consumer` and `e2e/quartz-consumer` now cover the nine families in package and CLI-copy modes.

### Quartz covers every Recipes composition (`@voltui/components` minor, `@voltui/cli` minor)

`specs/archive/v2/11-quartz-composition-coverage.md`. Released in `@voltui/components` 1.4.1 and
`@voltui/cli` 1.4.0; `@voltui/agent` source was unchanged by this work.

- `@voltui/components/quartz` adds Quartz implementations of **Progress, Slider, Textarea, Navigation Menu and
  Combobox** (Quartz Headless 0.16.0 `Progress*`, `Slider*`, `NavigationMenu*` and `Combobox*` directives; Textarea is
  a native adapter on the Quartz form-field registry, as Input is). Same selectors, inputs, models, outputs, classes and
  `data-*` hooks; Volt keeps its ControlValueAccessors, the Combobox value, `queryChange` and polite live region, and
  the navigation link's current-destination mark. One contract runs against both engines
  (`packages/volt/testing/coverage-contract.ts`) plus a DOM differential. Not carried over (recorded in
  `contract-exceptions.json`): `NgpComboboxPortal`, Combobox `container` / `scrollToOption` / `allOptions`, Navigation
  Menu trigger `cooldown`. The Quartz Navigation Menu follows the APG disclosure navigation pattern instead of
  ng-primitives' menubar roles (`docs/headless-backends.md`, "Known differences").
- Backend support is now 25 families with a Quartz implementation, 11 shared, 9 ng-primitives only (Autofill, Date
  Picker, Drawer, File Upload, Input OTP, Popover, Range Slider, Toast, Toolbar — none used by the catalog).
- The CLI's composition registry marks **all 63 compositions** and both starters as Quartz-capable (previously 55): the
  eight unblocked are `blocks/hero-split`, `blocks/hero-product`, `layouts/analytics`, `blocks/playground`,
  `blocks/contact`, `blocks/contact-map`, `layouts/top-nav` and `recipes/async-search`. Package-mode requirements name
  the new `components.quartz-composition-coverage` capability where the closure needs it.
- Recipes' install panel and the MCP server (`find_compositions`, `generate_composition_command`) report the same
  generated compatibility, with the capabilities that ship it.
- The default ng-primitives entry point is unchanged.

Quartz backend for whole applications (`specs/archive/v2/10-quartz-composition-parity.md`). Released as
`@voltui/components` **minor** content in 1.4.1 (additive Quartz exports; the default entry's public API is
unchanged), `@voltui/cli` **minor** content in 1.4.0 (additive `--base` for compositions and starters) and
`@voltui/agent` **patch** content in 0.6.1 (the distribution skill). Recipes, the docs and the MCP server are
deployed, not versioned.

### Quartz covers both application starters (`@voltui/components`, minor)

- `@voltui/components/quartz` now has Quartz implementations of **Avatar, Button, Dialog, Dropdown Menu, Form Field,
  Input, Meter, Pagination, Search, Sidebar and Tooltip** (and `VoltNativeSelect`, `toggleVariants`,
  `toggleGroupItemVariants`), and re-exports every engine-free family (Alert, Badge, Breadcrumbs, Card, Empty State,
  Resizable, Separator, Skeleton, Spinner, Table, Theme) — one import path for a Quartz application. Same selectors,
  inputs, models, outputs, classes and `data-*` hooks; each family runs one contract against both engines and a DOM
  differential. Deliberate differences (ng-primitives re-exports, tooltip / menu options Quartz 0.16 has no counterpart
  for, the dialog role on Quartz's panel) are recorded in `lib/quartz/contract-exceptions.json` and
  `docs/headless-backends.md`.
- Table, Separator and Breadcrumbs became engine-free in **both** entry points: three ng-primitives directives that only
  wrote static attributes were replaced by the same attributes written by Volt (identical rendered attributes, checked
  against the previous DOM; breadcrumb links keep their `data-hover` / `data-press` / `data-focus-visible` hooks through
  Volt's `injectVoltInteractions`). `VoltSidebarItem` moved to its own file (same export).
- Bundle isolation holds: no Quartz production bundle contains ng-primitives (checked on the packed starters).

### One canonical backend classification (`@voltui/cli`, minor; Recipes, MCP and docs deployed)

- `cli/lib/backend-support.js` classifies each family from what its code imports, transitively: shared, Quartz
  implementation, unpublished, or ng-primitives only. The CLI manifest (`backends`, `backendSupport`), the composition
  registry (`backends`, `unsupported`, `componentClosure`), `packages/shared/lib/backend-support.generated.ts`, the
  tables in `docs/headless-backends.md` and `COMPONENT_STATUS.md`, Recipes and the MCP server all derive from it
  (`pnpm generate:backend-support`, part of `pnpm check:generated`). Generation fails when an entry point and the
  classification disagree or an export difference is not recorded.
- A composition or starter supports Quartz only when its whole closure does: 55 of 63 compositions and both starters
  today (blocked: Progress, Slider, Textarea, Navigation Menu, Combobox).

### Backend-aware compositions and starters (`@voltui/cli`, minor)

- `volt composition|starter add … --base=ng-primitives|quartz`, independent of `--mode`; `list --base=quartz` filters;
  `info` lists supported backends and what blocks the others. Unsupported combinations are refused before any write,
  naming the component or nested composition. Package mode imports `@voltui/components/quartz` and plans the Quartz
  packages; copy mode copies the Quartz components. Engines are never mixed (UI folder, `volt.json`, record).
- `.volt-compositions.json` records `"backend": "quartz"` (absent = ng-primitives, so existing records are unchanged);
  `composition diff` compares with the recorded backend's reference; re-adding with the other backend is refused.
- Release capabilities `components.quartz-application` (1.4.1) and `cli.composition-backends` (1.4.0).

### Recipes, MCP and agents (deployed / `@voltui/agent` patch)

- The install panel offers ng-primitives / Quartz (experimental) only for entries that support Quartz and shows mode,
  backend, the CLI version it needs, destination and tracking; unsupported entries name the blocking component. Starter
  pages list their backends with integration notes and known differences. New copy in en/es/uk through Glossa.
- MCP: `find_compositions` returns `backends` (supported, unsupported with reasons, component families, Quartz packages
  and capabilities) and filters by `backend`; `generate_composition_command` takes `base` and refuses a Quartz install
  for an unsupported entry. The distribution skill and `VOLT_UI_PROMPT.md` teach the same rule.

### Known limitations (no package)

- Quartz stays experimental. Quartz 0.16.0 declares `@angular/*` ^21 peers: Angular 22 installs need
  `--legacy-peer-deps`. The Quartz Select, Switch and Checkbox do not register with the Quartz form field (Input and
  Native Select do); name them with `htmlFor` / `aria-label`.

---

### Earlier in this release: composition CLI and application starters (`@voltui/cli`, minor; `@voltui/agent`, patch)

Composition CLI and application starters (`specs/archive/v2/09-composition-scaffolding.md`): `@voltui/cli`
**minor** content in 1.4.0 (new commands, additive); `@voltui/components` no source change; `@voltui/agent`
**patch** content in 0.6.1 (skills). Recipes, the docs roadmap and the MCP server are deployed, not versioned.

### Compositions from the CLI (`@voltui/cli`, minor)

- **`volt composition list|info|add|diff`** installs any Recipes block, layout or pattern (63 today) from a
  registry shipped in the tarball — offline, no Git, no website. Stable catalog ids (`recipes/settings-form`
  keeps its id although its page is under `/patterns/`); unknown ids fail with suggestions and are never
  read as a destination.
- **Package or CLI-copy mode** (`--mode`, else the project's record or its evidence; ambiguous → asks).
  Copy mode writes `Ui*` source with imports computed from each file to `--ui`, and copies the components
  it needs once. The transform is the canonical TypeScript the websites use, transpiled into the tarball.
- **One validated plan** (`--dry-run`, `--json`): composition files, components, shared helpers, barrel,
  records and dependencies before any write; conflicts stop the command (`--force` replaces only composition
  files); **customised components are kept**, their imported exports checked; incomplete copies and Quartz
  folders stop it; destinations must resolve (symlinks included) inside one package. Writes go through the
  journal of `volt add`: rollback of this operation's writes, a file edited after planning is not
  overwritten. `--install` runs one install with npm, pnpm, Yarn or Bun and reports what it did if it fails.
- **`--track`** writes `.volt-compositions.json` (separate from `.volt-ui.json`, whose readers reject
  unknown fields); **`volt composition diff`** compares read-only with the running CLI's source, with the
  `volt diff` statuses and exit codes.
- **`volt starter list|info|add|diff`**: two application starters assembled from the compositions — an
  admin application (responsive sidebar shell, theme and account menus, overview with loading/empty/error
  states and an invite dialog, invoices data table, settings form) and a product website (navigation,
  hero, logos, features, pricing, FAQ, sign-up, footer). They never edit routes, configuration, bootstrap
  files or styles: integration is explicit, documented, and works with Theme Studio exports.
- Packed size: 129 076 → 326 544 bytes (unpacked 557 259 → 1 299 743; 266 → 350 files), the composition
  sources and the transpiled transforms; no tests, pages or website assets.

### Recipes, MCP and agents (deployed / `@voltui/agent` patch)

- Every composition page shows **Install with the CLI** in the selected mode, with a version notice until
  npm serves `@voltui/cli` 1.4.0; the manual source stays. New `/starters` section with live previews (the
  admin starter navigates its own routes), integration guidance and what the application owns, in en/es/uk.
- MCP: `find_compositions` adds `install.cli` (capability, commands, manual fallback) and returns starters
  (`kind: "starters"`); new `generate_composition_command` (validated ids and paths, argv, version-aware).
  Release capabilities `cli.composition`, `cli.starter`, `agent.composition-guidance`.
- Skills (distribution, adoption, forms, styling, router) and `VOLT_UI_PROMPT.md` teach inspect → discover
  → install (or fall back) → keep customisations → connect app logic → validate.

### Known limitations (no package)

- Firefox still does not grow a Button whose label wraps to three or more lines (`min-height: fit-content`
  and every intrinsic keyword are ignored there; reproduced, no compatible CSS fix without changing how a
  consumer `h-*` replaces the height). Two lines fit in every engine.
- Compositions are verified with the default ng-primitives components only; the CLI refuses Quartz folders.
  (Superseded by the Quartz work above.)

---

Theme authoring and accessible design systems (`specs/archive/v2/08-theme-authoring.md`). Per package, all
released as: `@voltui/components` **minor** content in 1.4.1 (additive theme API, two additive inputs,
two accessibility fixes); `@voltui/cli` no CLI source change — its packed registry carries the component
changes, 1.4.0; `@voltui/agent` **patch** content in 0.6.1 (styling skill). Theme Studio,
the guides and the MCP server are deployed, not versioned.

### Custom themes (`@voltui/components`, minor)

- **`voltCustomColor(name)` / `voltCustomStyle(name)`** declare a palette or style your own stylesheet
  defines (for example a Theme Studio export). They validate the name (lowercase identifier, at most 48
  characters, not a shipped preset) and return a branded `VoltCustomColor` / `VoltCustomStyle`; nothing is
  registered globally. `provideVoltTheme`, `applyVoltTheme`, `persistVoltTheme` and `[voltTheme]` accept
  them (`VoltAnyThemeOptions`, `VoltThemeColorName`, `VoltThemeStyleName`); `VoltThemeOptions` without
  type arguments is unchanged. `voltThemeInitScript({ customColors, customStyles })` restores a stored
  custom palette before first paint; before, a stored or default custom palette was silently dropped.
- **Malformed theme names are no longer written or stored.** `applyVoltTheme` ignores a `color`/`style`
  that is not a safe identifier (with a development warning) instead of writing it to `<html>`, and
  `persistVoltTheme` does not store it. Typed callers cannot pass one; this only changes untyped calls.

### Accessibility and localization (`@voltui/components`, patch)

- **Long labels reflow.** Button (and `button[voltButton]`, `a[voltButton]`) no longer uses
  `whitespace-nowrap`: a label longer than its space wraps instead of widening its container off-screen
  (reproduced at 320 CSS px and emulated 200 % zoom with Spanish and Ukrainian labels, in the page, a
  dialog and a drawer). One line keeps exactly the control height; `h-*` from the consumer still replaces
  it; two lines fit in every engine (`leading-tight`), more grow the box where `min-height: fit-content`
  is supported (not Firefox).
- **Focus is visible in forced-colours mode.** Every `outline-none` in the library is now
  `outline-hidden` (Tailwind v4): identical normally, but the focus outline survives Windows High
  Contrast, where the box-shadow ring is dropped. Before, tabs, inputs, combobox and buttons showed no
  focus there.
- **Translatable built-in names:** `label` on `volt-pagination-first|previous|next|last` and
  `toggleLabel` on `volt-combobox` (English defaults unchanged). The date-picker example now derives
  weekday headers, the month label and the first day from `LOCALE_ID`.

### Theme Studio 2.0 (deployed, no package)

- Every shipped palette is a starting point; palette, style preset, density and shape overrides are
  separate, and only overrides are exported as CSS (an untouched draft exports what it always did).
- Versioned theme project JSON (strict validation, deterministic, round-trip) for import/export, and a
  local library in this browser only: draft recovery, save, open, duplicate, rename, delete; corrupt,
  newer-schema, quota and no-storage cases handled without overwriting anything.
- Undo/redo (a picker drag is one step), unsaved state, per-token, per-palette and whole-draft reset, hex
  field beside the native picker; CSS, project JSON and TypeScript shown, copied and downloaded from one
  draft.
- Live contrast inspector: the pairs and maths of `check:contrast` (now `packages/shared/lib/contrast.ts`,
  shared, output unchanged), both modes, role thresholds, navigation to the token, explicit undoable
  hue-preserving suggestions, and a plain list of what it does not check.
- The preview is painted by the exported stylesheet itself and shows three interactive applications
  (dashboard, settings form with validation, data table with menu/dialog/select) with state, density, mode
  and width controls. It agrees with an exported consumer on 36 computed properties in three engines.

### Documentation, MCP and AI context (`@voltui/agent`, patch; the site and MCP server are deployed)

- Theme System guide (en/es/uk): the custom-theme contract, import order, scopes, first paint, copy mode,
  palette vs style vs density, with an availability note; `docs/theme-contract.md` and the Storybook
  theming page follow.
- `get_theme_info` adds `customThemes` (steps, usage, name rule, copy mode, availability), additively.
  `volt-ui-styling` skill and `VOLT_UI_PROMPT.md` describe the same contract.

### Consumer verification (repository only, no package)

- `check:examples` compiles the TypeScript blocks of the installation, theme and customization guides in
  both modes; excerpts are marked `// Fragment:`, the three locales must carry the same code, and the
  inventory lists the capabilities each example needs.
- `e2e/contracts/theme-custom.spec.ts` (and its CLI-copy twin) proves a Theme Studio export in light, dark
  and nested scopes, with density, a style, overlays, the whole page and the init script;
  `e2e/contracts/adaptive.spec.ts` covers reflow, emulated zoom, visible focus, forced colours and reduced
  motion.

Consumer adoption and release fidelity (`specs/archive/v2/07-consumer-adoption.md`). Per package:
`@voltui/components` and `@voltui/cli` have **no source change** in this initiative (their 1.4.1 and
1.4.0 are unchanged); `@voltui/agent` **patch** (0.6.0 → 0.6.1: skill content and installer text). Everything
else is the websites, the MCP server (deployed, not versioned) or repository tooling.

### Release integrity (repository only, no package)

- **Missing GitHub Releases are tagged from publication evidence.** A version on npm without a Release was
  tagged at the commit that first introduced its number, which is not the published artifact when more work
  merged while publishing was blocked. The release script now uses npm's recorded `gitHead`, the provenance
  commit and any existing tag, requires them to agree and to be in history, and reports `release-unresolved`
  instead of guessing. A version published by the run is tagged at the run's commit, and refused if npm
  recorded another.
- **Independent packages are released independently.** A Trusted Publisher rejected for one package (nothing
  published) no longer holds back the others; `@voltui/agent` declares `dependsOn: @voltui/cli` and waits for it.
- **`pnpm release:readiness`** (read-only, `--json`): per package the source and npm versions, the action the
  Release workflow would take, the `[Unreleased]` classification, published files changed since npm's recorded
  commit, and what blocks a release. CI and the Release job print it.
- **`release:bump` keeps changelog entries with the version that ships them**: when the source already holds an
  unpublished version, `[Unreleased]` is folded into that version's section. Sections for versions that never
  reached npm (0.8.4, 1.4.0, 1.4.1) are marked `(not published to npm)`.
- **OIDC diagnostics.** An exchange answered 404 lists the owner-side checks from npm's documentation (exact
  workflow file, `npm publish` allowed — new configurations allow only stage publish —, the two-day expiry).
  `RELEASING.md` has the recovery procedure for the three packages.

### Recipes: package and CLI-copy mode (deployed, no package)

- Every block, layout and pattern can be shown, copied and installed as the npm package or as CLI-copied
  source (`Ui*`, `ui-*`, `../ui/<component>` imports, `npx @voltui/cli add …`), with its supporting files and
  install commands following the same switch, shared across pages. What is shown is what is copied.
- A generated manifest of the 63 compositions (`pnpm generate:compositions`) is derived from the pages and
  fails when a page's preview and copyable source differ, a file imports something a consumer lacks, or the
  catalog names a component the source does not import.
- The Sidebar layout showed the library's own implementation (not compilable in a consumer project) and was
  skipped by the copied-source check; it is now a consumer shell on the public API.
- The copy transform rewrites re-exports, tolerates comments in import lists and refuses namespace, default,
  side-effect, dynamic and deep imports instead of leaving a package import in a copy.
- **Settings form pattern** (found by the onboarding exercise, reproduced in Chromium and Firefox): an error
  message that appeared when a field lost focus moved Save under the pointer and the click was lost; focus
  after an invalid submit stayed on Save because it ran before zoneless change detection. Messages now appear
  from the first Save on; focus moves to the first invalid field.
- Guides (en/es/uk): Copying a recipe covers both modes; a new Workflow patterns guide explains the settings
  form, async search and data table — what they solve, the state the application owns, where the service plugs
  in, loading, errors and recovery.

### Version-aware documentation (deployed, no package)

- `packages/shared/lib/release-capabilities.ts` lists what the docs describe that npm may not serve yet (CLI
  `--path`, `--track`, `diff`, multi-component add; Quartz entry point, theme scope and density, new type
  exports, `aria-describedby` forwarding, numeric attribute strings), each with the version that ships it and a
  probe. `pnpm stats` records source and npm `latest` of all three packages.
- Short notices on the Introduction, Input and Checkbox pages (en/es/uk) name the version a feature needs and
  npm's latest; they disappear once npm has it.
- Introduction: the Tailwind setup now registers the PostCSS plugin and imports Tailwind before the theme
  (following it literally produced no utilities), and the theme example compiles on the published package
  (`density` is described beside it, with its version).
- The Textarea usage example binds `[rows]="4"`, which every published version accepts.

### MCP server (deployed, no package)

- `get_project_info` reports the versions it describes, npm's latest and every release capability; with the
  installed `componentsVersion` / `cliVersion` / `agentVersion` it says what that project lacks.
  `get_component` and `get_usage_example` add the component's availability. Additive.
- `generate_cli_command` validates component names (with suggestions), accepts several components, quotes paths
  for a POSIX shell, refuses control characters, option-like and `..` paths, and returns `argv`. With
  `cliVersion` it explains what that version cannot run and uses the positional destination where `--path` is
  missing; without it the command is unchanged and `availability` says what npm lacks.
- **`find_compositions`** (new): Recipes blocks, layouts and patterns by intent, kind or component, with install
  commands per mode, placement, source location and the application-owned state of each workflow.

### AI context (`@voltui/agent`, patch)

- Skills (distribution, adoption, component selection, forms, styling, router) send agents to
  `find_compositions` before hand-building a section, shell or workflow, and separate the documented source from
  what npm serves (`get_project_info`; never recommend an unpublished version). `VOLT_UI_PROMPT.md` and the
  installer's next steps follow.

### Consumer verification (repository only, no package)

- **`pnpm check:published`** answers "does what the sites advertise work with the packages a consumer can
  install today?": it installs npm's latest of the three packages in an isolated project (exit 2 when npm cannot
  be read; never a local fallback), probes every capability claim both ways, requires every documented export to
  be published or listed as unreleased, runs every copy-mode command the sites show with the published CLI, and
  compiles all usage examples and compositions in both modes. CI job `published`.
- `check:copied-source` compiles every composition in both modes, the CLI copy made by the CLI tarball.
- `check:consumer` compiles all compositions in both modes in the isolated project (first proving they fail
  without the packages the pages list), and builds four of them as an onboarding app in both modes — prerendered,
  hydrated, one copied component customised and found by `volt diff` — with browser checks.

### Keeping customised copies (`@voltui/cli`, minor)

Additive and opt-in. A project that never passes `--track` sees no new file and no new requirement.

- **`volt add --track`** records what was copied in `<dir>/.volt-ui.json` (schema 1): per file the
  SHA-256 of the copied bytes, its owning components (a shared helper once, with every owner) and the
  CLI, registry and copy-transform versions that produced it. No source text, absolute paths or other
  project data. Once a valid record exists, later adds keep it up to date; `--dry-run` never writes it;
  it is written last inside the existing rollback; a corrupt or unsupported record stops `add` before
  any write. Deleting it breaks nothing.
- **`volt diff <component>... [--path=<dir>] [--json]`** compares a copy, and the shared helpers it
  imports, with the source shipped in the CLI that runs (not npm's latest), offline and without Git.
  Strictly read-only: no file, mode or mtime changes, including on errors; symbolic links that leave
  the target are refused. With a record it reports `unchanged`, `reference-changed`, `local-changed`,
  `matches-reference`, `both-changed`, `missing` or `reference-removed` per file; without one,
  `unknown-origin`. Unified local → reference diff; `--json` prints a versioned report (stdout is only
  JSON). Exit status 0 (no differences), 1 (differences), 2 (invalid input or untrusted record).

### AI context, MCP and docs site (`@voltui/agent`: patch; the site and MCP server are deployed, not versioned)

- The distribution skill, the installer's next steps, `VOLT_UI_PROMPT.md` and the hosted setup content
  describe `--track` and `volt diff`.
- MCP: the GET discovery response now lists `find_components` (it was registered but not advertised);
  advertised and registered tools, resources and prompts come from one inventory and are tested
  against each other. `generate_cli_command` accepts `diff` (with `json`) and `add` with `track`.
- voltui.dev component pages link to the Recipes workflows built with them (settings form, async
  search, data table); the AI/MCP guide lists `find_components`.

### Consumer distribution (`@voltui/cli`, minor)

Additive. The v1 positional `target-dir`, every command and the default destination keep working.

- **`--path=<dir>` / `--path <dir>`** names the destination explicitly; every other argument is then a
  component, so `volt add button buton --path=./ui` fails before writing. The positional form still
  works and, when the trailing argument is a bare name, the CLI says it read it as a directory and
  suggests `--path` (or the component it may have meant).
- **Arguments are validated per command.** Unknown flags (with a suggestion), value flags without a
  value, values on boolean flags, conflicting repeats, extra positionals and unknown commands are
  errors with exit status 1. _Behaviour change:_ they used to be ignored (`volt add button --yes`
  succeeded; `volt add button ./ui card` silently dropped `card`; `volt foo` printed help with status 0).
- **The project is resolved from the destination.** The nearest `package.json`, its pnpm/npm/Yarn/Bun
  workspace root and the package manager (`packageManager` field, else the lockfile). Without a
  destination the default is `src/app/ui` of the nearest `package.json`, also from a subfolder; a
  workspace root asks which application. `volt.json` lives beside that `package.json`.
- **Versioned, per-component dependencies.** The packed registry records each package's range (from
  `@voltui/components`' `package.json`) and the version tested with it; `volt add` asks only for what
  the copied files import (Card: `clsx` and `tailwind-merge`; a Quartz copy never `ng-primitives`),
  including `@floating-ui/dom`, which Select needs and was never mentioned.
- **`--install` policy.** One command in the resolved package (npm workspaces: `--workspace` from the
  root); compatible versions are kept, a package present only transitively is declared, Angular is
  never upgraded, an incompatible version, a missing Angular, an ambiguous manager or the Volt UI
  repository stops the command before the first write, and the result is verified after the install.

### Components (`@voltui/components`, minor)

- **`aria-describedby` on Input and Textarea reaches the native control** (additive input). It used to
  stay on the `volt-input` / `volt-textarea` host, which has no role, so the control had no
  description outside a form field. Inside `volt-form-field` the ids are added to the hint and error
  descriptions; outside one Volt writes them after render (a server-rendered page gains the attribute
  on hydration). The static attribute is no longer left on the host.

- `ng-primitives` dependency moves to `^0.132.0` (was `^0.131.4`; 0.x carets are minor-locked, and
  0.132 is the version now built and tested). Since 0.132 every toast placement gets its live region
  in the page up front, so the first toast is announced; Volt's toast contract is unchanged.
- Number inputs that use `numberAttribute` accept attribute strings in strict templates
  (`input<number, unknown>`): `<volt-textarea rows="4">`, `max="10"` on Slider, Range Slider, Meter
  and Progress, `length` on Input OTP and `pageCount` on Pagination failed to compile in consumer apps.

### Documentation and AI context (`@voltui/agent`, patch; the site and MCP server are deployed)

- One authority per technical fact. The API extractor is rebuilt on the TypeScript compiler API
  (aliases, `input.required`, `model()` and its output, host-directive I/O with resolved types,
  inheritance, every `cva()`, barrel exports); unsupported source is an error, not a missing row. It
  corrected three wrong rows (Navigation Menu variants, Listbox default, Pagination `page`).
- The MCP server serves inputs, outputs, selectors, variants and npm packages generated from the
  source; the hand-written table (which listed an Avatar `delayMs` and a Sidebar `collapsed` input that
  do not exist) is gone. `get_usage_example` also returns the complete example in both modes.
- Every component usage example can be shown and copied as the npm package or as CLI-copied source;
  what is shown is what is copied. All examples compile in both modes (`pnpm check:examples`); fixed
  undeclared icon elements, a button nested in a button, an invalid Navigation Menu snippet and MCP
  fragments missing required inputs.
- `pnpm check:ai-docs` no longer regenerates the manifest; `pnpm check:generated` validates it.
- The roadmap (en/es/uk) states the post-1.0 sequence; the headless layer and Tailwind-free
  distribution are deferred.

### Consumer verification (repository only, no package)

- `pnpm check:consumer` installs the packed tarballs into an isolated Angular project and exercises the
  installed CLI, both distribution modes with SSR and hydration, every example, dependency isolation,
  the bundle baseline (`specs/v2/bundle-baseline.json`) and the browser behaviour. Runs in CI.

### CLI integrity (`@voltui/cli`, patch)

Fixes, no new commands or flags. Command names, the positional `target-dir`, `--force`, `--dry-run`,
`--install`, `--base` and `volt.json` behave as before, except where noted.

- **`volt init` no longer replaces an existing `index.ts`.** It always rewrote the barrel, so re-running
  init in a project deleted its exports, imports and comments. A missing directory or barrel is still
  created; an existing barrel is kept byte for byte, and repeated init changes nothing. A target that
  is not writable gets a readable message instead of a stack trace.
- **`volt add` plans the whole request as one operation.** `add tooltip sidebar` copied Tooltip first and
  then refused Sidebar because its dependency (Tooltip) now existed, leaving half an install. Components,
  their transitive dependencies, shared helpers and the barrel change are now resolved and deduplicated
  once, in either order.
- **Identical files are reused; edited files are protected.** A file identical to the Volt UI source is
  left untouched instead of being a conflict, so re-adding an untouched component no longer needs
  `--force`. A component file _or a shared helper_ (`utils.ts`, `form-control-state.ts`, …) that differs
  is a conflict naming the path; previously an edited shared helper was skipped silently and left stale.
  `--force` still replaces them explicitly.
- **Nothing is written unless the whole request is valid.** A conflict in a later component, an unknown
  name, a missing source or an unsupported base now stops the command before the first write. If a write
  fails, the files this command replaced are restored and the ones it created are removed.
- **The barrel only grows.** Missing exports are appended; an export already present in any quote style
  is not duplicated, and comments, imports and custom code stay as they were.
- **`--dry-run` prints the real plan**: requested components, dependencies, shared files, each file's
  create/reuse/replace/conflict, and the barrel exports to add. It reports conflicts (exit status 1)
  instead of listing files the real run would refuse, and still writes nothing.
- **A failed `--install` says what was done.** The copied files stay in place and the CLI prints the
  install command to run by hand.

### Interaction reliability: nested composites (`@voltui/components`, patch)

Fixes, no new API. Selectors, inputs, outputs and value shapes are unchanged.

- **A toggle group, radio group or tabset inside a tab panel owns its own arrow keys.** ng-primitives
  roving-focus groups inherit the nearest group around them, so these joined the outer tab list: they had
  no tab stop (Tab skipped them), and ArrowRight on a thumbnail moved to the next tab. Tabs, Toggle Group,
  Radio Group and Toolbar now each own their group (the primitive's documented `inherit: false`). A toggle
  group or radio group placed in a Toolbar still joins the toolbar's single tab stop, as before.
- **A tabset inside a tab panel no longer hides that panel.** The inner panels shared the outer panel's
  state, which turned it `data-state="inactive"` (and so `display: none`).
- **Radio Group and Toggle Group mark the form control touched when focus leaves the group**, not when an
  arrow key moves focus between their items. Both backends.
- **Quartz Toggle Group: Tab enters a single group on its pressed item**, which follows a programmatic
  selection without taking focus — the behaviour the ng-primitives backend got in the previous change.
- **Recipes: Gallery Tabs** declares its thumbnails inside the tab panel again; the template-outlet
  workaround is gone. Copy-and-own users need this library change for the block's arrow keys.

### Components (`@voltui/components`, minor)

Feedback from migrating a production AnalogJS 2.9 / Angular 21 SSR site from 1.3.3. Additive and backward
compatible. Three of its reports are already fixed in the unreleased 1.4.x source (accordion panels that
stayed open after closing, Navigation Menu `variant`/`layout`, `radiogroup` on a single toggle group); they
reach consumers with the next publish.

- **Navigation Menu link `current`.** `active` always wrote `aria-current="page"`, wrong for an in-page
  section link on a one-page site. `current="location"` (or `step`, `date`, `time`, `true`) says which kind;
  `page` stays the default. `data-active` is unchanged.
- **Tooltip on components that render their own button.** `voltTooltip` on `volt-toggle` or `volt-switch`
  never appeared on keyboard focus (the primitive listens for `focus` on the host, which is not what takes
  focus). It now shows when focus lands inside the host, hides when it leaves, and describes the focused
  button with `aria-describedby`.
- **Accordion arrow keys (ng-primitives backend).** ↓/↑ (→/← when horizontal) move between headers, wrapping,
  and Home/End jump to the first/last, as the Quartz backend already did. Every header stays a tab stop.
- **Toggle Group item `buttonClass`.** Classes for the inner `<button>`, merged over the variant's, so an
  item can be reshaped (a full-bleed image thumbnail) without global CSS. `class` still styles the host.
  Both backends.
- **`voltThemeInitScript()` and `persistVoltTheme()`.** The inline `<head>` script an SSR app needs so a
  visitor's stored theme is applied before the first paint, and the function that stores it. Validates every
  value, follows `prefers-color-scheme` until the visitor picks (`followSystem`), escapes itself for inline
  use. Documented on the Themes page.
- **Docs and MCP.** The tooltip `context` reaches the template as a signal (`label()`), now stated in the
  guide and the MCP with an example. `get_project_info` and `get_component` report `describesVersion` (the
  `@voltui/components` version the answers describe) so an agent can tell when the installed package is
  older; `get_component` says when to pass `mode: "package"`. Navigation Menu metadata lists `variant`
  and `layout`.

Not in this change: a `string | null` value for single toggle groups (a breaking type change; noted for the
next major) and a decorative, segmented progress indicator (a new atom, to be designed separately).

### Release tooling (repository only, no package)

- **Trusted Publishing preflight.** Every release from 1.4.0 on failed with a bare `npm error 404 … PUT`:
  npm 11 swallows a rejected OIDC exchange and publishes without a credential. The release script now does
  the exchange first and, when npm refuses, publishes nothing and reports npm's answer and the identity it
  was shown. `@voltui/components` 1.4.0 and 1.4.1 and `@voltui/cli` 1.4.0 are not on npm yet (npm `latest`
  is 1.3.3); the next successful run publishes the versions in the source (components 1.4.1, CLI 1.4.0).
- **`pnpm release:bump <patch|minor|major>`** replaces `release:minor` (which only ran `release:check`). It
  computes the next version from npm, updates every file that carries it, and refuses to skip a version that
  was never published.

### Docs site (deployed, no package)

- Doqs pages (Introduction, Themes, Customization, Form Field, Input, Checkbox, Select) render in the site's
  documentation shell again: the full sidebar, outline and pager instead of a sidebar listing only the
  Markdown pages. The Agent Skills page lists the skills again (it read "0 skills").

Patch release of `@voltui/components`. Backward compatible: no selector, input or output is removed or
renamed. It also carries the forms contract hardening and the Doqs documentation work listed below, which
were merged after 1.4.0 was cut.

### Tooltip, Toggle Group and Button fixes — `@voltui/components`

No public API change: the same selectors, inputs and outputs. Each fix has a regression test that failed
first.

#### Fixed

- **Tooltip — string content never showed.** `[voltTooltip]="'Save'"` (or `voltTooltip="Save"`) logged
  `[ngpTooltipTrigger]: Tooltip must be a string, TemplateRef, or ComponentType…` on hover or focus and
  rendered nothing. The cause was not the duplicate `voltTooltip` input on the wrapper — Angular writes a
  bound value to both the host and its host directive — but the input transform of ng-primitives'
  `NgpTooltipTrigger` (0.131), which turns every string into `null` before the primitive's own string
  handling can see it. `VoltTooltip` no longer aliases `ngpTooltipTrigger`; it passes its content through
  the trigger state, so strings and `TemplateRef`s both reach the primitive. Covered by unit tests (hover
  and keyboard focus, string, `TemplateRef`, a string that changes) and a browser contract against the
  built package. Popover and Dropdown Menu do not take strings and were not affected.
- **Toggle Group — `radiogroup` in single mode.** With `type="single"` the items are `role="radio"`, but
  the container was `role="group"`; radios must be owned by a `radiogroup`. The container is now
  `radiogroup` in single mode and stays `group` with `type="multiple"`, and follows `type` when it changes.
  Both headless backends (ng-primitives and Quartz). Queries such as `getByRole('group', { name })` on a
  single-select group need `radiogroup`.
- **Button — `ghost` and `link` without preflight.** These variants now set `bg-transparent` themselves.
  An app that imported only `tailwindcss/theme.css` + `utilities.css` showed them with the browser's grey
  button background. With preflight the rendered result is unchanged (measured in Chromium).

#### Documented

- The README, the `volt-ui-distribution` skill, the MCP setup guide and `VOLT_UI_PROMPT.md` say to keep
  the full `@import 'tailwindcss'`: its preflight is the reset Volt's components are styled on, and
  without it native buttons, links and inputs keep the browser's font, padding and colours.

### Forms contract hardening — `@voltui/components`, `@voltui/cli`

Backward compatible: one additive input (`required` on Select), nothing removed or renamed. Each fix has a
regression test that failed first; the Checkbox and Select ones run against both headless backends.

#### Added

- **Select — `required`.** Exposes `aria-required="true"` on the combobox trigger; with `formControl` /
  `ngModel` it also adds Angular's required validator, as on Input. Same input on the Quartz Select.

#### Fixed

- **Select — touched while choosing.** A pointer press on an option moved focus into the popup, which
  blurred the trigger and marked the control touched _before_ the value was committed: a required select
  briefly showed (and announced) its error while the reader was choosing. Focus moving into the select's
  own popup is no longer leaving the field; dismissing the popup by clicking elsewhere still is. (The Quartz
  Select already behaved this way and passes the same contract test.)
- **Select — disabled options.** Options with `disabled` now carry `aria-disabled="true"`. The primitive
  only wrote `data-disabled`, so assistive technology was not told and the dimmed style
  (`aria-disabled:opacity-50`) never applied.
- **Native Select — consumer `id`.** `<select voltNativeSelect id="fruit">` kept a generated id instead of
  `fruit`, so `<label for="fruit">` named nothing. The `id` input of the primitive is now exposed.
- **Checkbox — bound `indeterminate` with Forms.** The Forms setup write (and any write of the value the
  checkbox already has, e.g. a "select all" parent re-syncing) cleared a bound `[indeterminate]="true"`,
  which the parent's unchanged binding never sent again. Only a write that changes the value resolves the
  mixed state now. Both backends.
- **Checkbox, Input — generated ids are numbered per application.** They came from module-level counters,
  so on a server the same page rendered `volt-checkbox-58` on one request and `volt-checkbox-3` on the
  next, never matching the browser's count during hydration. A per-application source (`volt-ids.ts`,
  copied by the CLI like the other shared helpers) makes every request render the same ids.
- **Form Field — stale error reference.** When a `<volt-error>` was removed because the value became
  valid, its id stayed in the control's `aria-describedby`, pointing at an element that no longer existed.

#### Documented

- The error-announcement policy of `<volt-error>` (an alert, announced when inserted: render it once the
  field is touched, not per keystroke), the Select keyboard contract (no typeahead) and the trigger label
  (`displayWith`, because closed options are not rendered).

### voltui.dev documentation on Doqs (site only — no package change)

- The introduction, themes and customization guides and the Form Field, Input, Checkbox and Select pages
  are Markdown served by Doqs 0.15 (`@doqs/analog`, upgraded from 0.13) at their existing URLs, in
  English, Spanish and Ukrainian, with live examples shown as their own source and interactive
  playgrounds built on the real components. The rest of the documentation is unchanged. The Doqs region
  is loaded only under `/docs`. See `docs/doqs-docs.md`.
- `/es/docs` and `/uk/docs` now redirect to the introduction in that language; they used to land on the
  unprefixed `/docs/introduction`.
- Corrected copy: the introduction listed three installation options after announcing two, and described
  Volt as built only on ng-primitives; the themes guide pointed at a moved file and left out
  `data-density`.

### Component polish — `@voltui/components`, `@voltui/cli`

Additive: no selector, input, output or Forms contract was removed or renamed.

#### Added

- **Navigation Menu — `variant` and `layout`.** `variant: 'subtle' | 'pill' | 'underline' | 'outline'`
  (default `subtle`, the previous look) sets how the current page (`active`, `aria-current="page"`) is
  marked; `layout: 'inline' | 'contained'` (default `inline`) adds a self-sized, bordered surface for
  centred or floating bars. Both are set once on `volt-navigation-menu`; links and triggers inherit them.
  The root reflects them as `data-variant` / `data-layout`. Exported: `navigationMenuVariants`,
  `navigationMenuItemVariants`, `VoltNavigationMenuVariant`, `VoltNavigationMenuLayout` (CLI copies get
  `variants.ts`). The open-submenu state looks the same in every variant: it is not a destination.
- **Date Picker — day names.** Each day button is named with its full date in `LOCALE_ID`
  ("Wednesday, July 15, 2026") instead of only its number; an `aria-label` you set still wins.

#### Fixed

- **Navigation Menu — disabled items.** `disabled` links and triggers were announced but drawn as enabled
  (the styles targeted `:disabled`, which an anchor never matches and the primitive never sets). They now
  dim and drop the pointer; a disabled trigger also carries `aria-disabled`.
- **Navigation Menu — vertical lists** stack their items when `orientation="vertical"`.
- **Date Picker — pointer and selection.** Enabled days show the pointer cursor (they showed the text
  cursor), disabled days do not, and dragging across the grid no longer selects text. Month controls
  gained the focus-visible ring every other control has. Range corners use logical sides (correct in RTL)
  and a one-day range keeps both corners.
- **Date Picker / Date Range Picker — month of an outside date.** A range picker given a `[startDate]` in
  another month now opens on that month (the single picker already did), and both pickers report the
  month they moved to through `[(focusedDate)]` — the label bound to it showed the wrong month.
- **Empty State — long words.** An unbroken word (a URL, a long compound) widened the panel past a narrow
  screen; text now wraps anywhere it must. Spacing follows density.

#### Changed

- **Spinner and Empty State are `stable`.** Promoted against the acceptance bar in `COMPONENT_STATUS.md`
  (browser, package, CLI copy, theme and SSR evidence). No API change.
- Navigation Menu links are transparent at rest (they painted `bg-background`), so they sit correctly on
  any surface; on the default page background nothing changes.

### Theme system — `@voltui/components`, `@voltui/cli`

The five palettes and five styles now reach the parts that paint, in the package and in CLI copies. No
selector, input, output or Forms contract changed, and no public token was removed. The default look
moves a little: see **Visible changes**. Contract: [`docs/theme-contract.md`](docs/theme-contract.md).

#### Added

- **Token contract.** `--border-width`, `--ring-width`, `--ring-offset-width`, `--spacing-component` and
  `--spacing-gap` were declared by every preset and read by no component; they are now consumed. New roles,
  each with a reader: `--surface-elevated`, `--track`, `--volt-control-border-width`, `--volt-divider-width`,
  `--volt-radius-pill`, `--volt-border-emphasis`, `--volt-surface-tint`, `--volt-control-solid-border`,
  `--volt-shadow-xl`, `--volt-shadow-tint`, `--volt-press-x|y|scale`, `--volt-track-size`,
  `--volt-track-border-width`, `--volt-thumb-size`.
- **Tailwind utilities** from those tokens (`h-control-md`, `px-inset-sm`, `p-card`, `gap-stack`,
  `rounded-pill`, `bg-track`, …). `cn()` knows them, so a consumer's `class` replaces them.
- **Density**, independent of the style: `density: 'compact' | 'comfortable' | 'spacious'` on
  `provideVoltTheme` and `applyVoltTheme`, or `data-density` on any container. Nested densities replace each
  other instead of multiplying, and a control never drops below a 24px target.
- **`[voltTheme]`** themes one container with the same tokens, on the server too. Overlays declared inside
  the scope keep it even though they render at the end of the body (`VoltThemeInherit`, also a
  `voltThemeInherit` attribute for your own portalled content).
- **`themes/tokens.css`** (the contract without body and scrollbar rules) and **`themes/all.css`** (every
  palette and style). `themes.css` and the presets are unchanged entry points.
- Theme Studio exports reproduce in a standalone app: see **Fixed**.

#### Fixed

- **Slider, Range Slider — vertical orientation.** `orientation="vertical"` announced itself correctly and
  rendered a horizontal track. Track, range and thumbs now follow the orientation; the host defaults to
  `h-48`, which `class` replaces.
- **Slider, Range Slider — `FormControl.reset()`.** `writeValue(null)` was ignored, so the thumb stayed where
  it was while the control held `null`. It now returns to the `value` (or `low`/`high`) input, clamped to
  `min`/`max`, without emitting. The control keeps `null` until someone moves the thumb.
- **Ghost — focus.** `--volt-shadow-sm: none` voided the whole `box-shadow` Tailwind builds, so anything with
  `shadow-sm` (outline buttons, inputs in a group) showed no focus ring. Ghost also raises its ring to 2px.
- **Brutal — radius.** `--radius: 0` made `calc(0 + 0.125rem)` invalid, which only looked right by falling back
  to zero. It is `0rem`, and the radius scale is a multiple of `--radius`, so `rounded-xl` stays square.
- **Brutal, Retro — dark mode.** Their offset shadows were drawn in `--border`, close to the page in dark mode.
  They are now drawn from the text colour and are visible in all five palettes.
- **Progress — indeterminate.** With `value = null` the bar painted full. It now shows a short centred bar,
  which pulses unless the visitor prefers reduced motion.
- **Switch.** The thumb no longer leaves the track when a style draws a 2px border.
- **`shadow-xl`** on Dialog and Drawer now follows the style. It was Tailwind's default in every preset.
- **Theme Studio.** The export wrote `--shadow-*`, which Tailwind inlines and no component reads, so exported
  shadows had no effect; it now writes `--volt-shadow-*`, plus `--destructive` and the scope selectors. The
  preview uses the same function. Starting palettes are read from the shipped CSS instead of a second copy.

#### Changed

- **Palettes.** All five were reworked: neutrals carry the palette's hue, dark mode separates page, surface,
  raised surface and border, and status colours keep their meaning next to the accent (Sage's success, Glacier's
  info). `--secondary` is a quiet tinted fill in every palette; in Sage and Ember it was a second accent.
- **Styles** differ in borders, shadows, weight, spacing, focus and press, not only in radius.
- **Progress** puts label and value on one row above the track, with the same `volt-progress-label` and
  `volt-progress-value` projection. Progress and Meter draw their track with `--track`.
- **Docs site.** The header swatches, playground, Theme Studio preview and theme guide render with `voltTheme` and
  the shipped tokens; the site's own copy of the Tailwind mapping and of its scrollbars is gone. The landing
  tour's timer is a row of segments, so it no longer reads as a task in progress.

#### Visible changes to plan for

- Default `background` is `oklch(0.985 …)` rather than pure white, and dark backgrounds are lighter than before.
- Input is `rounded-md`, matching Select. Combobox is 40px, matching Input and Select (it was 36px).
  Toggle `lg` is 44px, matching Button `lg` (it was 48px). Table header cells are 44px (they were 48px).
- `rounded-sm|lg|xl` are multiples of `--radius` rather than offsets from it. At the Sharp default they are the
  same values; at other radii they differ.
- Soft and Ghost are slightly taller than Sharp (`--spacing-component`). Their values were retuned, since they had
  never been applied: at the old 1.25, a 40px control would have become 50px.
- Slider and Range Slider reserve the thumb's height, so they no longer overlap the row below.
- Custom palettes keep working: new roles are derived. To use a custom palette in a `voltTheme` scope, add the
  scope selectors (`docs/theme-contract.md`). A custom `--radius: 0` should become `0rem`, and a custom shadow of
  `none` should become `0 0 #0000`.
- A CLI copy needs `themes.css` from the same version: re-copied components use the new utilities.

#### Deprecated

- `--border-style`: declared, read by nothing, kept through 1.x.

Found by the 1.4 contract verification (`docs/quality/headless-contract-verification.md`); each fix has a failing test
first and is verified on both headless engines where the family has two. No API is removed or renamed. **Release note:**
1.4.0 is not on npm yet (npm `latest` is 1.3.3); if it is still unpublished when this merges, these ship in 1.4.0,
otherwise they need 1.4.1.

### Fixed — `@voltui/components`

- **Tabs** (default entry point): with `[activateOnFocus]="false"`, Enter and Space now activate the focused tab. Before,
  a manual-activation tablist could only be changed with a pointer.
- **Select** (default entry point): a pointer selection returns focus to the trigger instead of leaving it on `<body>`;
  an empty `multiple` value shows the placeholder, and a falsy single value (`0`, `''`) shows its label instead of the
  placeholder.
- **Accordion** (both entry points): a closed panel takes no space, and an item closed after being opened is hidden
  again. The content's `grid` class was discarded by `twMerge` in favour of `block`, so the panel never collapsed
  (Quartz: a blank gap per closed item; ng-primitives: a re-closed `multiple` item stayed visible). The 200 ms open /
  close transition now runs.
- **Toggle** (both entry points): the pressed `solid`, `outline` and `ghost` colours apply as declared. The classes did
  not go through `cn()`, so a pressed `solid` toggle painted primary-foreground text on a 15% tint (1.2:1 contrast).
- **Navigation Menu**: Escape inside an open panel closes it and returns focus to its trigger. With
  ng-primitives 0.131 the overlay's own Escape listener removed the panel before the panel could reset
  the item and restore focus, so focus fell to `<body>`.
- **Skeleton**: is `block`, so `width` / `height` apply in any parent. Inside a block container (the documented
  `space-y-2` text lines) it painted 0×0.
- **Table**: a `volt-table-caption` names its table (`aria-labelledby`); a consumer `aria-label` / `aria-labelledby`
  wins. `role="caption"` on a custom element does not name a table by itself, so captioned tables were unnamed.

### Added — verification

- `.github/workflows/contract-evidence.yml` (**Volt UI — Contract Evidence**, not a required check): browser contracts
  for the default backend, the nine dual-backend families against the packed tarball and published Quartz in four
  consumer modes, and the Angular compatibility matrix, in Chromium, Firefox and WebKit, with downloadable HTML / JSON /
  JUnit reports and a job summary (`scripts/contract-evidence-summary.mjs`).
- Tier 1 catalog smoke (`e2e/contracts/catalog.spec.ts`) for the 21 families with no previous browser assertion;
  programmatic-write, validation, `ngModel`, axe, focus-visibility, closed-panel layout and theme × appearance paint
  parity suites for the dual-backend consumers (`e2e/quartz-consumer/`).

## [1.4.0] - 2026-11-02 (not published to npm)

`@voltui/components` 1.4.0 never reached npm. `@voltui/cli` 1.4.0 was published on 2026-12-03 (see [1.4.1]).

> Never published to npm: the release job was refused by npm (see 1.4.1 and "Release tooling" above). Its
> changes ship in 1.4.1.

Minor release: the first opt-in alternative headless backend, **experimental**. Additive; every existing import,
selector and the default ng-primitives implementation are unchanged. `1.4.0` was prepared on 2026-10-30 but never
reached npm (its publish was rejected), so it is released as the cumulative version of everything merged since 1.3.3:
Quartz Checkbox, Switch, Toggle, Radio, ToggleGroup, Tabs, Accordion, Listbox and Select, and the CLI `--base` option.
The internal milestones 1.5-1.7 were never npm versions and are not skipped numbers: they are folded in here.

**Experimental Quartz backend, known limits:** nine components, not the full catalog; Quartz Headless `0.16.0` declares
`@angular/*` peers of `^21.0.0`, so Angular 22 needs `--legacy-peer-deps` until Quartz widens them (the contract suite
passes on Angular 22.2); Quartz `Select` lacks `container`, `scrollToOption` and `allOptions`. See `docs/headless-backends.md`.

### Added — `@voltui/components`

- **`@voltui/components/quartz`**: `VoltRadioGroup` / `VoltRadioItem` and `VoltToggleGroup` / `VoltToggleGroupItem` on
  Quartz Headless (experimental), with the same selectors, inputs, models, outputs, classes and `data-*` hooks as the
  ng-primitives ones. `ToggleGroup.value` stays a `string[]` in both modes; the Quartz `T | null` / `T[]` split is mapped
  inside the wrapper. Quartz's process-wide element ids are not rendered, so SSR and hydration agree.

- **`@voltui/components/quartz`**: `VoltTabs` / `VoltTabsList` / `VoltTabsTrigger` / `VoltTabsContent` and `VoltAccordion` /
  `VoltAccordionItem` / `VoltAccordionTrigger` / `VoltAccordionContent` on Quartz Headless (experimental), same selectors, inputs,
  models, outputs, classes and `data-state` / `data-open` hooks. Ids are counted per application; Quartz's implicit first-tab / first-item
  selection never reaches the model. Differences from ng-primitives are listed in `docs/headless-backends.md`.

### Added — `@voltui/components` (Quartz Listbox and Select)

- **`@voltui/components/quartz`**: `VoltListbox` / `VoltListboxOption` / `VoltListboxSection` / `VoltListboxHeader` / `VoltListboxTrigger` and `VoltSelect` /
  `VoltSelectContent` / `VoltSelectItem` / `VoltSelectLabel` / `VoltSelectSeparator` on Quartz Headless (experimental), with the same selectors, inputs, models, outputs,
  classes and `data-selected` / `data-active` / `data-disabled` hooks. `Listbox.value` stays a `T[]` in both modes and `Select.value` a scalar (an array with
  `multiple`); the Quartz split is mapped inside the wrappers and programmatic writes are never echoed into Angular Forms. `container`, `scrollToOption` and
  `allOptions` have no Quartz equivalent and are absent from the Quartz `VoltSelect` (a template that sets them fails to compile). `VoltNativeSelect` is unchanged.
  Differences from ng-primitives are listed in `docs/headless-backends.md`.

### Added — `@voltui/cli`

- `volt add listbox select --base=quartz` (the supported list is now nine components).
- `volt add tabs accordion --base=quartz` (the supported list is now seven components).
- `volt add radio toggle-group --base=quartz` (and `volt init --base=quartz` now lists five supported components).
  The copy includes the two small shared helpers the Quartz wrappers use (`quartz-ids.ts`, `quartz-attributes.ts`).

### Added — `@voltui/components`

- **`@voltui/components/quartz`**: Checkbox, Switch and Toggle backed by Quartz Headless (experimental).
  Same class names, selectors, inputs, models and outputs as the main entry point; the same Tailwind classes
  and `data-*` styling hooks, so colour and style presets apply unchanged. `@quartz-headless/core` and
  `@quartz-headless/primitives` `^0.16.0` are optional peer dependencies. Import one implementation per component.
- The main entry point does not load Quartz and the Quartz entry point does not load ng-primitives
  (checked on the built bundles).

### Added — `@voltui/cli` 1.4.0

- `volt init|add --base=ng-primitives|quartz` (default `ng-primitives`), recorded in a small `volt.json` and reused
  by later `volt add` calls. `volt list --base=quartz` lists what a base supports.
- A Quartz request for a component without a Quartz implementation, an unknown base, a base that contradicts
  `volt.json`, or a Quartz copy into a directory already holding ng-primitives copies is rejected before anything is
  written. `--install` installs only the packages the copied source imports.
- The manifest gains an additive `backends` field; its existing shape is unchanged.

### Known limitations (no package)

- Quartz 0.16.0 declares `@angular/*` peers of `^21.0.0`: Angular 22 works (the full suite passes on 22.2.4) but npm
  needs `--legacy-peer-deps` until Quartz widens its ranges.
- A disabled Quartz Toggle is natively `disabled` (out of the tab order); the ng-primitives one keeps focus with `aria-disabled`.
- voltui.dev pages are not updated yet: the Glossa token was rejected (HTTP 401) while preparing this release. The
  documentation is in Storybook, `docs/headless-backends.md` and the package README.

## [1.3.3] - 2026-10-19

Patch release: improve visual state contrast without changing component APIs.

### Fixed — `@voltui/components`

- **`volt-radio-item` was difficult to see when unchecked**, especially in dark themes. Its boundary
  now uses the semantic `input` token and its hover, focus-visible and disabled states are explicit.
- **Primary text failed WCAG AA contrast in several built-in palettes.** Primary and primary-foreground
  values now meet the text contrast relationship in light and dark appearances.
- **The current documentation-sidebar link fell below WCAG AA contrast on its tinted background.**
  Sidebar selection uses the semantic accent surface, a visible ring and `aria-current="page"`.
- **Component-source code views had no accessible name and skipped heading levels.** Read-only editor
  fields now use the translated section label, and documentation section headings descend in order.

### Fixed — `@voltui/cli` 1.3.3

- The copied radio source and generated manifest include the same radio state fix as the package.

### Fixed — voltui.dev

- Active navigation is visible on desktop and mobile, including `aria-current` on mobile links.
- The landing workflow cards no longer fade their text during scroll entry and exit. Status text uses
  the regular foreground; the success check remains a semantic success-colored mark.

## [1.3.2] - 2026-10-17

Patch release: behavioural fixes found by testing the consumer contract in real browsers and in
isolated Angular 21 and 22 projects, and Angular 22 support. No API removed; every fix is behaviour a
consumer could already reasonably expect. `@voltui/agent` ships its own minor, `0.6.0` (below).

### Fixed — `@voltui/components`

- **The package could not be installed into an Angular 22 app.** The peer range was `^21.2.0`, so npm
  stopped with `ERESOLVE`, although the package compiles and passes every browser contract on 22.
  Peers are now `^21.2.0 || ^22.0.0`. Two peers the package really needs are now declared:
  `@angular/router` (imported by the bundle) and `@angular/cdk` (a peer of `ng-primitives`; left to
  npm it resolves to the newest CDK, which an older Angular cannot run — install it at the same major
  as `@angular/core`). Both Angular 21.2 and 22 are verified against the packed tarball in a project
  outside the repository (`pnpm check:angular-compat`).
- **`volt-range-slider`, `volt-date-picker`, `volt-date-range-picker` and `volt-pagination` froze on a
  static value** — the same ng-primitives controlled-mode latch that hit four components in 1.3.0.
  `[low]="20"`, `[date]="d"`, `[startDate]`, `[page]="1"` rendered correctly and then ignored every
  interaction; `[(date)]` never received a calendar click. Volt now owns the value and mirrors it into
  the primitive without emitting.
- **`volt-combobox` with a selected value offered only that option when opened** (local filtering
  filtered by the input's text, which is the selected label). It filters by what the user typed.
- **`volt-radio-group` answered Left/Right in a column.** The default `vertical` orientation never
  reached the primitive when the input was not bound; ArrowUp/ArrowDown did nothing.
- **`volt-radio-item` had no accessible name** when labelled with `<label for>` or `aria-label`:
  `aria-labelledby` pointed at an empty span and the `id` sat on the host element. `id`, `aria-label`
  and `ariaLabel` now go to the radio button, like `volt-checkbox`.
- **`volt-date-picker-previous-month` / `-next-month` were not buttons** — a custom element with no
  role and no tab stop, unreachable from the keyboard. They now carry `role="button"`, `tabindex`
  and Enter/Space activation.
- **`volt-date-picker` never marked a form control touched**, and showed the current month when a
  form set a date in another one. It now reports touched when focus leaves the calendar and brings a
  programmatically set date's month into view.
- **`voltTooltip` ignored its documented defaults** (300 ms show, 100 ms hide, 8 px offset,
  `useTextContent` off) and used the primitive's own (0 ms, 500 ms, 4 px, on). The documented
  defaults now apply.
- **A pressed `volt-toggle` failed WCAG AA contrast** (primary text on a primary tint). Pressed text
  uses the foreground colour.
- File upload docs promised "click to upload" on a dropzone that only takes drops; the picker is the
  `voltFileUpload` button.

### Changed — `@voltui/agent` 0.6.0

The monolithic skill is split into single-responsibility skills (`volt-ui` router, `-adoption`,
`-component-selection`, `-forms`, `-overlays`, `-styling`, `-distribution`) that never copy a
component API. **The MCP server tells agents what Volt contains; the skills teach when and how to use
it.** Claude Code, Codex and OpenCode get every skill; Cursor, Windsurf (new `.windsurfrules`),
Copilot and Gemini CLI get a short block of the same skills' digests. The MCP server gains
`find_components` (by intent, with `useWhen` / `notFor` / `related`), category and status on
`list_components`, and `mode: package | copy` on `get_component` / `get_usage_example` —
`get_usage_example` used to tell agents to `import { UiButton } from '@voltui/components'`, a name the
package does not export. `VOLT_UI_PROMPT.md`'s catalog is generated from the library source; it had
listed Alert, Dialog and Tabs as beta and an `<ui-file-upload>` element that never existed.

### Internal

- A real-browser component contract suite (`e2e/contracts`, Chromium · Firefox · WebKit) against the
  built package; Storybook state stories, interaction and axe tests; `check:dogfood`;
  `specs/TESTING.md`, `specs/state-ownership.md` and a generated `specs/behavioral-contracts.md`.
- `check:ai-docs` compares AI-facing content with the library (selectors, exports, status, peer range)
  instead of only the component list.
- The Release workflow generates the CLI manifest before packing (the run after #174 failed with
  "Missing public/manifest.json").

## [1.3.1] - 2026-10-16

Patch release: components that froze or hid their state since the ng-primitives 0.131 upgrade in
1.3.0. No API removed; every fix is a behavior a consumer could already reasonably expect.

### Fixed

- **`volt-radio-group`, `volt-toggle-group`, `volt-slider` and `volt-listbox` froze when given a
  static initial value** (`value="a"`): a click emitted but the selection never moved. ng-primitives
  now latches a primitive into controlled mode the first time its `value` input is defined, and
  Volt forwarded `value` straight to it. Volt now owns `value` and mirrors it into the primitive
  without emitting, so a static value, `[(value)]` and forms all work. Existing specs only bound
  `[(value)]` or a form control, which is why they stayed green; a new contract spec
  (`static-value.spec.ts`) covers the static case for every value component.
- **`volt-toggle` showed no pressed state in the `outline` variant**, and only a near-invisible
  one in `default`/`ghost` on dark themes. Pressed toggles now use the primary color (tint, text,
  and border for `outline`).
- **`volt-toggle` and `volt-toggle-group-item` dropped `aria-label`**, so icon-only toggles had no
  accessible name. Both now forward it to the native button, like `volt-switch` and
  `volt-checkbox`.
- **`[voltToolbarButton]` gains a pressed style** for `aria-pressed`, and the docs demo uses
  toggle buttons for Bold and Italic.
- **CLI:** copies the new shared `mirror-value.ts` with the components that use it.

### Added — `@voltui/components`

- **`volt-checkbox` takes an accessible name** through `ariaLabel` / `aria-label`, forwarded to
  the native button exactly like `volt-switch`. A checkbox beside plain text (no `<label>`) had
  no way to be named.
- **Translatable accessible names** for the two parts that hard-coded English: `volt-breadcrumbs`
  takes `ariaLabel` (default `breadcrumb`) and `volt-drawer-close` takes `label` (default
  `Close`). Found while localizing the docs site.

### Changed — `@voltui/mcp` is now `@voltui/agent`

The installer is renamed because it installs more than MCP config: the skill, rules and snippets as
well. `npx @voltui/agent claude` replaces `npx @voltui/mcp claude`; arguments are unchanged. The new
package starts at `0.5.0` (a package cannot be renamed on npm); `@voltui/mcp` is deprecated and gets
no further releases. The bin is `volt-ui-agent`, the folder `cli/agent/`, release tags `agent-vX.Y.Z`.

Also in this release of the installer (toward 1.0):

- **Safe to re-run.** JSON configs are merged, `.cursorrules` and `copilot-instructions.md` get a
  delimited `volt-ui:begin/end` block that is replaced in place (your own text is never touched; they
  used to be overwritten), and a config that is not valid JSON is left alone with an error.
- **Flags:** `--all`, `--dir`, `--url`, `--dry-run`, `--uninstall`, `--yes`, `--help`, `--version`.
  An unknown agent or option now fails with exit code 2 instead of silently opening the menu, and
  running without a terminal no longer hangs.
- **Copilot** also gets `.vscode/mcp.json`, so VS Code connects to the MCP server instead of only
  reading instructions.
- Tests for every agent, idempotency, merge, dry-run and uninstall; a README; `LICENSE`; Node 20+.
- **Three more agents:** `codex` (`.codex/config.toml` block + skill), `gemini` (`.gemini/settings.json`
  `httpUrl` + `GEMINI.md`) and `opencode` (`opencode.json` remote MCP + skill). An existing
  `[mcp_servers.volt-ui]` table in Codex's config is left alone.
- **`npx @voltui/agent doctor`** checks the installed files against what the package would write
  (`ok` / `outdated` / `missing` / `invalid`) and sends the endpoint a real MCP `initialize`.
  `--offline` skips the network. Read-only; exits 1 on a problem.
- **The endpoint is `https://voltui.dev/api/mcp`.** Re-running the installer moves a config that still
  points at `volt-ui.pages.dev` (the old host keeps answering).

### Fixed — hosted MCP endpoint

- **`/api/mcp` answered `406 Not Acceptable` to clients that send both `Accept` types** in the
  deployed Worker (it passed locally). The handler now states the `Accept` the transport requires
  itself — every reply is plain JSON — and a test posts `initialize` with both, one, a wildcard and
  no `Accept`. `/api/mcp/setup` lists the three new agents.

### Changed — docs site

- `/docs/ai-skill` installs with `npx @voltui/agent claude` instead of a `curl` into
  `.agents/skills/`; `/docs/ai-mcp` renders the manual config it already described (the block was
  empty), lists the new agents and `doctor`. All links and the canonical origin use `voltui.dev`.
- **One source for installer content.** `cli/agent/content.js` feeds both the installer and the hosted
  `/api/mcp/setup` endpoint (`pnpm generate:mcp-content`, checked by `pnpm check:generated`), replacing
  two hand-mirrored copies.

## [1.3.0] - 2026-10-16

**Volt UI 1.3 — Async Data & Angular Integration**. Backwards compatible; see [MIGRATION.md](./MIGRATION.md).

### Added

- **Server-side Combobox search.** `filterMode="manual"` renders `items` exactly as supplied (the
  default `"local"` is unchanged and still narrows them by label). `(queryChange)` emits the text
  the user typed — never the label Volt writes back after a selection — so it is safe to start a
  request from. `loading`, `loadingText`, `emptyText` and `resultsText` cover the dropdown states,
  announced once through a single polite live region; the visible rows are `aria-hidden`. Volt owns
  no networking, debounce or cancellation: the application does, and the Async Search recipe shows
  latest-response-wins.
- **`a[voltBreadcrumbLink]`** (`VoltNativeBreadcrumbLink`): breadcrumb styling on your own anchor, so
  `routerLink`, `queryParams`, `fragment`, `routerLinkActive` and `ariaCurrentWhenActive` just work.
  Volt does not import the router. `<volt-breadcrumb-link href>` stays for plain URLs and shares the
  same classes.
- **`VoltAriaInvalid`** (internal helper, copied by the CLI as `aria-invalid.ts`).

### Changed

- **ng-primitives 0.110.2 → 0.131.2** (peer `^0.131.2`; Angular 21 and 22 both supported). Volt's
  public API is unchanged; see MIGRATION for the behaviour upstream changed.
- **Alert is stable** (was beta). No API change.
- Combobox options without a template now render `itemLabel(item)` instead of `[object Object]`.
- Toast: a non-error `volt-toast` no longer sets its own `role="status"`; the toast container is the
  live region. Errors still use `role="alert"`.
- The CLI now transforms shared helper files (`aria-invalid.ts`, …) like components.

### Fixed

- `volt list --status=…` and the MCP server labelled 24 stable components `beta`: stability is now
  read from `COMPONENT_STATUS.md`, the only hand-maintained copy, and `pnpm manifest` fails for a
  component with no row.
- AI docs listed a non-existent `<ui-native-select>` element; it is `<select uiNativeSelect>`.
- `VoltInput`/`VoltTextarea` `state="error"` kept `aria-invalid` after ng-primitives began clearing it.
- Listbox no longer touches `window` during server rendering (fixed upstream); the SSR gate's
  Listbox exception is gone and cannot be re-added.
- Deprecated ng-primitives setters (`state.disabled.set(...)`) are no longer used.

### Tooling

- `pnpm check:generated` (CI and release) fails when `site-stats.ts` or `api-reference.generated.ts`
  is stale; `product-facts.spec.ts` ties version, component count, stability labels and the
  package/copy-and-own positioning together.
- Consumer fixtures `e2e/consumer*/async.html`: a relation picker and Router breadcrumbs, through the
  package and through `volt add`.

## [1.2.0] - 2026-10-15

**Volt UI 1.2 — Application DX & Composition**. Where 1.1 improved individual atoms, 1.2 tests
how they compose into real application workflows and fixes what that exposed. Backwards compatible;
see [MIGRATION.md](./MIGRATION.md).

### Added

- **Async-safe dialogs.** `<ng-template voltDialogRoot [dismissible]="!saving()">` and
  `VoltDialogRef.dismissible` switch Escape and overlay-click dismissal on and off _while the
  dialog is open_ — `closeOnEscape` / `closeOnClick` are only read when it opens, so they could not
  express "pending". `close()` and `[(open)]` still close it. `VoltDialogService.open()` also takes
  `dismissible: false` to start pinned.
- **`initialFocus`** (a CSS selector) on `voltDialogRoot` and `VoltDialogOptions`, so a destructive
  confirmation can focus _Cancel_ instead of whichever control comes first in the DOM.
- **`aria-disabled` styling on `voltButton`.** `aria-disabled="true"` dims the button and shows
  `not-allowed` without removing it from the tab order, so `aria-describedby` can explain why.
  Volt does **not** block clicks or Enter/Space for it — guard the handler (`if (blocked()) return;`).
  `disabled` is unchanged.
- **`VoltEmptyState`** (beta): `volt-empty-state` with optional `[slot=icon]`, `volt-empty-state-title`,
  `volt-empty-state-description` and `[slot=actions]`. Plain content: no live-region role, no
  implied error. `npx @voltui/cli add empty-state`.
- **Recipes** (platform, not in `@voltui/components`): tested, copyable _Settings form_ (validation,
  first-invalid focus, single pending save, failure keeps edits, retry, cancel to last saved),
  _Async search_ (stale-response protection, selection kept by id, error → retry) and _Data table_
  (loading, sort with `aria-sort`, filter, pagination, empty vs no results, error → retry).
- **Application-workflow benchmark** (`e2e/consumer`, `e2e/consumer-cli`): one admin CRUD screen built
  only from public APIs and run against both the npm package and `volt add` output — sort, filter,
  pagination, edit dialog with server validation, nested discard confirmation, pending delete with
  failure and retry, keyboard-only path.
- Gates: `pnpm check:copied-source` (compiles every Block, Layout and Recipe as a consumer would),
  `pnpm check:ssr` (server-renders the whole site in the Cloudflare worker and fails on any logged
  error), `pnpm test:e2e:ssr` (hydration), a reduced-motion audit of every Block, and a guard that
  every `Volt*` symbol in a usage snippet is a real export.

### Fixed

- **`window is not defined` from `afterNextRender` in the Cloudflare worker** (AppDashboard, HeroSplit,
  Resizable). Analog rewrites `ngServerMode` only in `core.mjs`/`platform-server.mjs`; Angular 21 keeps
  the guard in internal chunks, so browser-only hooks ran on the server. `vite.config.ts` now rewrites
  it in the remaining `@angular/*` chunks.
- **Sidebar:** links keep an accessible name (`aria-label`) when the sidebar is collapsed to icons.
- **`<button volt-button>` in examples** was an inert attribute (the selector is element-only) and
  rendered an unstyled button. Fixed in the Admin Dashboard and Sidebar layouts and the Dropdown Menu
  and Drawer usage snippets; `pnpm check:docs-completeness` now fails if it returns.
- **Block, Layout and Recipe source shown to copy** imported from the docs-only `volt` alias. It now
  shows `@voltui/components`, and the install command is derived from the source's imports.
- Breadcrumbs usage snippet imported `VoltBreadcrumbs*` names that do not exist.
- **Admin Dashboard layout:** named mobile-navigation trigger with `aria-expanded`, a single page
  heading with an actions area, real breadcrumbs, a keyboard-scrollable labelled table region.

### Known limitations (no package)

- `NgpListbox` (ng-primitives 0.110.2) calls `window.getComputedStyle` in `ngAfterContentInit`; Listbox
  logs `window is not defined` when server-rendered in a worker. The page still renders. Upstream.
- The mobile Sidebar sets `aria-modal` without trapping focus. Left for the Quartz-backed rewrite.
- `VoltError` is `role="alert"`; an `<volt-alert role="alert">` next to it announces twice. Use one.

### Changed

- **MCP installer moved under the `@voltui` scope.** `volt-ui-mcp` is now published as
  `@voltui/mcp` (`npx @voltui/mcp claude`), alongside `@voltui/components` and `@voltui/cli`.
  The old unscoped package stays on npm at 0.2.0 and is deprecated in favour of the new name.

## [1.1.0] - 2026-09-23

**Volt UI 1.1 — Consumer DX.** Driven by an audit of real apps built on Volt (DevFlare, ForgeCMS,
Wisp, Palette Crafter, Lumen Icons, CV Builder, Agentyx, the Angular Movement and Quartz sites).
Volt is used as an atom layer inside apps that own their layout and design; this release makes those
atoms easier and safer to consume. Backwards compatible — see [MIGRATION.md](./MIGRATION.md) for
the behaviour fixes you might notice.

### Added

- **Universal styling contract.** Every styled component now has a `class` input merged with
  `cn()` (tailwind-merge) onto the element that paints: 80+ parts gained `class`, and Skeleton,
  Table ×8, Resizable ×2 and DrawerContent stopped concatenating strings by hand. Wrappers
  (Input, Textarea, Select trigger, Label, Hint, Error, SearchClear, Breadcrumb parts, Sidebar
  parts) apply it to their native element and drop the host copy. Covered by a shared
  `describeClassContract()` suite across 29 components.
- **`voltButton` directive** (`VoltNativeButton`) for `<button>` and `<a>`: the same variants and
  sizes on the native element — `<a voltButton routerLink="/docs">`, no more `<a><volt-button>`.
  Anchors never get fake disabled semantics (a dev-mode warning explains why).
- **ARIA forwarding on `<volt-button>`:** `aria-label`, `aria-labelledby`, `aria-describedby`,
  `aria-expanded`, `aria-pressed`, `aria-controls`, `aria-haspopup` reach the inner `<button>`.
- **Input:** `size` (`sm`/`md`/`lg`), `state` (`default`/`error`/`success`), `class`, and an
  `aria-label` attribute alias. **Textarea:** `class`, `success` state, `aria-label`. Both show the
  error style whenever `aria-invalid` is set. **NativeSelect:** `class`. **Switch/Select:**
  `aria-label` attribute alias.
- **Card:** `class` on `VoltCard`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`,
  `CardFooter`.
- **Badge:** `success`, `warning` and `info` variants on the existing semantic tokens.
- **`VoltToastService`** (`show`, `success`, `error`, `warning`, `info`, `showTemplate`,
  `dismissAll`) and **`provideVoltToast()`** — no ng-primitives types needed; SSR-safe no-op on
  the server.
- **Controlled and imperative dialogs:** `<ng-template voltDialogRoot [(open)]>` and
  `VoltDialogService.open(template | component, { role, data, closeOnEscape, closeOnClick })`
  returning a `VoltDialogRef` whose `closed` promise resolves with the result. Works with drawer
  content too. Per-dialog `role: 'alertdialog'` is now honoured.
- **`VoltAlert`** (+ `VoltAlertTitle`, `VoltAlertDescription`): `default`, `info`, `success`,
  `warning`, `destructive`; no live-region role unless `role="status"` / `role="alert"` is set. Beta.
- **`VoltSpinner`**: `sm`/`md`/`lg`; decorative by default, `role="status"` with visually hidden
  text when given a `label`; slows down under reduced motion. Beta.
- Contrast audit gains status-colour pairs used as icons and borders (170 checks, all passing).
- Consumer regression fixtures in both `e2e/consumer` (npm package) and `e2e/consumer-cli`
  (copied source) for links styled as buttons, icon-only names, forwarded ARIA state, compact
  inputs, custom Card/Dialog/Drawer sizing, Reactive Forms validation, badges, alerts, spinners,
  the toast service and trigger/controlled/confirm dialogs.

### Fixed

- `<volt-input id>` / `<volt-textarea id>` / `<volt-checkbox id>` / `<volt-switch id>` duplicated
  the id on the host, so `<label for>` pointed at a non-labelable element.
- Inside `<volt-form-field>`, Input and Textarea overrode ng-primitives' generated id with `''`,
  so clicking the label did not focus the control.
- `<volt-label htmlFor>` outside a form field had its `for` removed and its click cancelled.
- Form controls did not update `aria-invalid` after programmatic `markAllAsTouched()`.
- The CLI left `<volt-*>` child tags in copied templates, so copied `input-otp` slots and
  `combobox` options (and the new toast service) never rendered.
- The contrast audit now rounds colours to the 8-bit sRGB the browser paints. That exposed eleven
  preset pairs rendering at 4.47–4.50:1 (and one 2.99:1 input border) that passed in exact maths;
  their tokens moved by 0.005 OKLCH lightness (`dusk` warning, `ember` muted/success/info,
  `glacier` primary/success, `sage` secondary/error/input, default `muted-foreground`). Verified
  against rendered pixels across all 5 colours × 5 styles × light/dark.
- API reference generation now documents every component in multi-component files (all six Card
  parts) and uses input aliases (`aria-label`) as the documented names.

### Deprecated

- `VoltButton.customClass` — use `class`. Still merged; removal is a 2.0 candidate.
- `NgpToastManager` / `provideToastConfig` and the `Ngp*` dialog re-exports are documented as
  low-level; prefer `VoltToastService`, `provideVoltToast()`, `VoltDialogService`. Not removed.

### Docs

- Package mode (`@voltui/components`) and copy-and-own mode (`@voltui/cli`) are documented as
  equal, first-class workflows. Usage snippets import from `@voltui/components`.
- New Alert and Spinner pages; Button, Badge, Card, Input, Form Field, Dialog and Toast pages show
  the 1.1 patterns. AI skill, installers, MCP server and prompt reference updated (and fixed: the
  form-field selectors are `ui-label`, `ui-hint`, `ui-error`).

## [1.0.1] - 2026-08-18

### Fixed

- `VoltSidebar` now supports `width` and `collapsedWidth` inputs, with CSS custom
  property fallbacks for app-wide or resizable sidebar widths.
- `VoltSidebarItem` now keeps projected `slot="icon"` content mounted across collapsed
  and expanded states, while keeping trailing content expanded-only.
- Added sidebar width documentation, API reference entries, usage snippets, and regression
  coverage for the configurable width and projected slot behavior.

## [1.0.0] - 2026-08-06

**Volt UI is stable.** The public API frozen at 0.9.0 is now locked for the `1.x` line —
see [`specs/api-freeze-0.9.md`](./specs/api-freeze-0.9.md) for the full inventory and the
new [Versioning & Stability](https://volt-ui.andersseen.dev/docs/versioning) docs page for
the ongoing semver promise (breaking changes only in majors, features in minors, fixes in
patches).

### Removed (BREAKING)

The three aliases deprecated in 0.9.0 are gone, with no further warning period — see
[`MIGRATION.md`](./MIGRATION.md) if you haven't already moved off them:

| Removed                                        | Replacement (already available since 0.9.0) | Component(s)                         |
| ---------------------------------------------- | ------------------------------------------- | ------------------------------------ |
| `volt-navigation-menu-link` attribute selector | `voltNavigationMenuLink`                    | `VoltNavigationMenuLink`             |
| `(resizing)` output                            | `(resizingChange)`                          | `VoltResizableHandle`                |
| `(dragOver)` output                            | `(dragOverChange)`                          | `VoltFileUpload`, `VoltFileDropzone` |

No components were removed or renamed, and no CLI-copied file paths changed — this is the
complete list of breaking changes between 0.9.0 and 1.0.0.

### Fixed

- **`VoltResizableHandle` crashed on every SSR render** of a page containing it:
  `ngAfterViewInit()` called `getBoundingClientRect()` unconditionally, and that hook
  still runs during SSR (it's not browser-only), so every server render of
  `/docs/components/resizable` threw and the handle's ARIA value attributes were stuck
  at their hardcoded defaults in the server-rendered HTML. Fixed by deferring the initial
  measurement to `afterNextRender()`. Verified against the SSR dev server directly and
  confirmed CLS 0.00 on a production build (no hydration-mismatch layout shift from the
  fix).
- The docs site's Component Catalog (introduction page and components index) listed nine
  components — `autofill`, `combobox`, `date-picker`, `file-upload`, `listbox`,
  `navigation-menu`, `resizable`, `sidebar`, `theme` — as "experimental," but
  `COMPONENT_STATUS.md` has had zero experimental components since well before this
  release; all nine are `beta`. Fixed the stale grouping on both pages.
- **The live sidebar and components grid showed 7 components as `beta` that
  `COMPONENT_STATUS.md` has listed as `stable` for a while**: `form-field`, `checkbox`,
  `switch`, `radio`, `slider`, `toggle`, `toggle-group`. The site's
  `component-metadata.ts` (a separate hand-maintained file) had drifted out of sync with
  the actual source of truth — verified each of the seven has full
  `ControlValueAccessor` + 145-236 lines of real spec coverage before relabeling. This
  was the majority of what made the catalog look mostly-beta; it wasn't that these
  components needed more hardening, the site just wasn't reflecting reality.
- Four demo pages (Tabs' Account/Password example, and the Login, Sign Up, and Settings
  layout demos) had `type="password"` inputs outside a `<form>`, which Chrome flags with
  a DOM advisory since password managers rely on form boundaries. Wrapped each in a
  `<form>` with submission prevented.
- **The homepage hero's decorative background collage overlapped the real terminal
  command bar** at common desktop widths — reproduced and confirmed broken at 1024px,
  1366px, and 1920px, where the decorative "terminal" panel rendered directly on top of
  the real copy-install-command control, and at 1024px the headline text itself
  collided with the decorative panel. The decorative panels were positioned from
  `100vw` with hand-tuned rem constants that didn't leave real clearance from the
  content column at any width; repositioned them relative to the same `max-w-7xl`
  container the real content uses, and raised the breakpoint that hides the decorative
  scene entirely from 900px to 1279px (there isn't reliably enough width between 900
  and 1280px for both the full-size headline and the collage). Verified clean at 1024,
  1279, 1280, 1366, and 1920px in both themes.
- **The homepage hero's two lower decorative panels overlapped each other**, leaving the
  "Workspace" card covering all but a ~30px strip of the "terminal" card at every desktop
  width. Both were anchored independently to the bottom-right corner with hand-tuned
  offsets and no layout relationship, so nothing kept them apart. Replaced the absolute
  anchoring with a single flow-laid flex column (`.scene-stack`), which makes overlap
  structurally impossible at any size, and dropped the decorative terminal panel — the
  hero already shows a real, working `npx @voltui/cli add …` command bar two columns
  over, so the fake one was duplicating the page's own message.
- **The demo preview frame pinned width-constrained demos to the left edge** instead of
  centering them, on every component page whose demo sets its own `max-w-*` (`search`,
  `autofill`, `combobox`, `select`, and others). The frame's `justify-center` had no
  effect because the content wrapper inside it was `w-full`. This is the misalignment
  reported during 1.0 QA and previously recorded as "could not reproduce"; it was fully
  deterministic, not a stale-HMR artifact. Now covered by an e2e assertion that the
  gutters either side of a `max-w-md` demo stay equal.
- Demo previews taller than 400px (`button`, `input`, `tabs`, `card`, `table`,
  `date-picker`, `navigation-menu`) were centered inside a fixed-height scroll box, which
  put the top of the demo above the scroll origin where it could not be reached. The
  frame now grows with its content instead of scrolling internally.
- **The landing hero overflowed the viewport on phones** and was silently clipped by
  `overflow-hidden` on `<main>`: the hero column is a flex item, so it refused to shrink
  below the install command's intrinsic width and the `truncate` on that command never
  engaged. The existing mobile e2e test could not catch this because it only asserted the
  document has no horizontal scroll — which the clipping guaranteed. Added `min-w-0`, and
  extended the test to assert the command bar's far edge stays inside the viewport.
- Same `min-width: auto` clipping fixed on the Create Theme page (the generated-CSS block
  pushed the whole column past a phone screen) and in the `table` demo (its scroll
  container was stretched instead of scrolling).
- The `navigation-menu` demo's menu bar was clipped rather than scrollable at phone
  widths; its dropdown content renders in a body-level portal, so the demo frame can
  scroll horizontally without cutting the open panel.
- The `chat` layout demo's conversation list squeezed the message pane off the edge of a
  phone screen, and the `kanban` demo's avatar stack pushed its "New Task" button past the
  frame. Both now collapse below `sm`, matching how the sidebar layout already goes
  off-canvas at that width.
- **`VoltInputOtp` never displayed anything.** `NgpInputOtpInput` was missing from the
  component's `imports`, so `ngpInputOtpInput` on the hidden field was an inert HTML
  attribute: the input accepted text but no slot ever filled, no slot ever showed the
  active caret, and the value was invisible in every usage. Fixed by importing the
  directive. Its documented `placeholder` (`'○'`) and `inputMode` (`'numeric'`) defaults
  were also declared on the component but never reached the primitive, so a default OTP
  field showed no placeholder and asked mobile keyboards for text instead of digits.
- **`VoltInputOtp` emitted `valueChange` twice per change**, because the component echoed
  the primitive's output into its own `value` model, which emits under the same public
  name.
- **`[formControl]` was silently disconnected on `VoltDatePicker`, `VoltInputOtp` and
  `VoltListbox`.** All three wrote `writeValue()` into their own `value`/`date` model
  rather than the host directive's state — the model is only the public alias for that
  state, so a form value never reached the calendar/slots/options. `VoltDatePicker` was
  broken in both directions: clicking a date never reached `onChange` either, so the
  control never updated. Every component with a `ControlValueAccessor` was then audited
  the same way (asserting the DOM reflects what the form wrote, not just that
  `FormControl.value` changed); the rest were already correct.
- **A `volt-resizable-handle` inside a vertical group resized horizontally.** The handle
  carried its own `orientation` input that had to be kept in sync with the group by hand,
  and nothing enforced it — the documented example omitted it, so the vertical demo
  rendered a column-resize bar that tracked `clientX` and set `width`. The enclosing
  group's orientation now always wins; the input remains as the fallback for a handle
  used outside a group. The unit test that covered this pressed ArrowRight in a vertical
  group and asserted it resized, so the bug was pinned in place rather than caught.
- **The Theme Studio's preview panel scrolled out of view** despite being `lg:sticky`:
  `overflow-hidden` on the page's `<main>` makes it a scroll container, which silently
  disables `position: sticky` for everything inside. Switched to `overflow-x-clip`, which
  still contains the decorative blurs without creating that container, and capped the
  panel's height so it scrolls internally rather than outgrowing short viewports.
- The Button demo showed its Variants row centered in a framed box while Sizes and States
  sat bare and left-aligned. All three sections now use the same framed, centered
  treatment.
- Three controls on the Create Theme page rendered **duplicate DOM ids** — a static
  `id="x"` on a Volt component stays on the host element _and_ is forwarded to the inner
  control, so `<label for>` pointed at the custom element rather than the field. Bound as
  properties instead.
- The Create Theme page rendered its generated CSS with inverted colors
  (`bg-foreground`/`text-background`), so in dark mode the export block appeared as a
  bright white panel. It now uses the same lazily loaded editor as every other code block
  on the site, with CSS syntax highlighting and the site's own theme.

### Added

- **One-click palette generation in the Theme Studio.** `Generate` builds a complete
  light _and_ dark palette — all 21 semantic tokens — from a seeded OKLCH ramp, with a
  harmony selector (analogous, complementary, triadic, monochrome). Generation is
  deterministic per seed, and every text/surface pair it produces is verified to clear
  WCAG AA: accents that land on the lightness crossover where neither white nor near-black
  text reaches 4.5:1 are walked away from it rather than shipped unreadable.
- **Palette Crafter interop.** The Theme Studio imports a JSON export from
  [Palette Crafter](https://palette-crafter.andersseen.dev) directly, mapping its
  `bg`/`fg`/`primary`/`secondary`/`status` scales onto Volt's tokens — the 50–950 scales
  are what make the opposite mode derivable, so one export fills both of Volt's modes.
  Generated palettes also link back to Palette Crafter with their seed, harmony and hue
  as query params, so a palette can be refined there and brought back.
- `dialog`/`drawer` now have an end-to-end test asserting the ARIA contract
  (`role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing at the title) when
  opened — previously nothing in the suite actually opened them to check. `toast`'s error
  variant (`role="alert"`) is now covered too; previously only the default `role="status"`
  variant had any test anywhere.
- New `/docs/versioning` page: the semver promise, what `stable`/`beta`/`experimental`
  mean going forward, and the Angular-major support policy.

### Changed

- **Every component ships `stable`; nothing is `beta` in 1.0.** 20 of them carried a
  `beta` label whose stated reason ("needs more forms, keyboard or focus coverage") was
  already satisfied — the form controls have full Reactive Forms specs and the overlays
  have Escape, outside-click, focus-return and positioning covered by the Playwright
  consumer suite. The remaining five were closed out by fixing the defects listed under
  _Fixed_ above and adding the coverage that would have caught them: calendar grid
  interaction for `date-picker`, real-browser `DataTransfer` drag/drop for `file-upload`
  (`e2e/file-upload.spec.ts`), per-slot fill/active/caret movement for `input-otp`,
  submenu open/swap/Escape for `navigation-menu`, and both-axis keyboard and pointer
  resizing for `resizable`. Test count 266 → 285.
  Two rows in `COMPONENT_STATUS.md` that claimed gaps contradicted by their own specs
  were corrected (`toolbar` has an arrow-key focus test; `select` delegates keyboard
  handling to ng-primitives rather than partially implementing it), and `range-slider` —
  listed in the release groups but missing from the table entirely — now has a row.
  `beta` and `experimental` stay defined as labels for components added after 1.0.
- The docs site's code blocks now share one `app-code-editor` component instead of three
  copies of the editor's load/theme/value lifecycle, which is what let the Create Theme
  page drift onto the wrong theme in the first place.
- `SDD.md` §12 "Roadmap to v1" replaced with a permanent Stability Policy section; the
  roadmap's history now lives in this changelog's `[0.5.0]`–`[1.0.0]` entries instead of
  being duplicated.
- `specs/SPEC.md`: the 0.5.0→1.0.0 release ladder is marked complete; routine post-1.0
  work follows ordinary semver instead of a per-minor plan.
- Removed "pre-v1"/"release candidate"/"may change before v1" language from `README.md`,
  `COMPONENT_STATUS.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CLI.md`, and the docs site
  (introduction, components index, AI-tool pages, homepage stats, header version badge).
- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `1.0.0`.

## [0.9.0] - 2026-08-06

**Release candidate for 1.0.** The public API is frozen as of this release: input,
output, and selector names below will not change again before 1.0 except for the
removal of the deprecated aliases listed in "Upgrade to 1.0". See
[`MIGRATION.md`](./MIGRATION.md) for the full 0.x → 1.0 upgrade guide.

### Upgrade to 1.0

Three deprecated aliases were added this release, all still working today, all
**removed in 1.0.0**:

| Deprecated (works today, warns in dev)         | Replacement              | Component(s)                         |
| ---------------------------------------------- | ------------------------ | ------------------------------------ |
| `volt-navigation-menu-link` attribute selector | `voltNavigationMenuLink` | `VoltNavigationMenuLink`             |
| `(resizing)` output                            | `(resizingChange)`       | `VoltResizableHandle`                |
| `(dragOver)` output                            | `(dragOverChange)`       | `VoltFileUpload`, `VoltFileDropzone` |

No components were removed or renamed. No CLI-copied file paths changed. Consumers on
0.8.x need no code changes to stay on the deprecated names through 1.0 — only to adopt
the replacements before then. Full detail in `MIGRATION.md`.

### Fixed

- **Docs site "API Reference" panel showed fabricated CVA variant options** for
  `toggle`, `pagination`, `toggle-group`, and `textarea`: the generator script's variant
  parser matched any `word:` pattern inside a class-string value (e.g. Tailwind's
  `hover:`, `focus-visible:`, `data-[selected]:` prefixes), not just real option keys —
  `toggle` showed 8 options instead of its real 4. Fixed the parser and re-verified every
  CVA-based component's options against its actual `variants.ts`.
- **`VoltNavigationMenuLink`'s selector was kebab-case** (`a[volt-navigation-menu-link]`),
  the only attribute selector in the library not using camelCase, carrying an
  unexplained lint suppression. Renamed to `a[voltNavigationMenuLink]`; the old
  attribute still works (multi-selector) with a dev-mode deprecation warning, removed in
  v1.0. Also fixed two bugs this surfaced: the component's own unit test used the
  camelCase name against the kebab-only selector, so the directive silently never
  attached and the test never really exercised it; and the public usage snippet showed
  `<volt-navigation-menu-link>...</volt-navigation-menu-link>` as an element with
  open/close tags, which never worked since the selector has always been attribute-only.
- **`VoltResizableHandle.resizing` / `VoltFileUpload`/`VoltFileDropzone.dragOver`**
  renamed to `resizingChange`/`dragOverChange` for consistency with every other
  continuous-boolean-state output (`checkedChange`, `pressedChange`, ...); the old names
  keep emitting in parallel, removed in v1.0. Found along the way:
  `hostDirectives.outputs` cannot map one primitive output to two public aliases (both
  silently go dead), so the dual-emit is bridged by injecting the host directive
  instance directly and forwarding its real output to both public names.

### Added

- `specs/api-freeze-0.9.md`: generated public API inventory (41 components, 87
  directives, 301 inputs, 42 outputs) — the v0.9 API-freeze reference. Generator logic
  (`scripts/generate-api-freeze.mjs`) shares its extraction module
  (`scripts/lib/api-extract.mjs`) with the existing docs-app API reference generator, so
  the two can't drift from each other.
- `MIGRATION.md`: 0.x → 1.0 upgrade guide.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.9.0`.

## [0.8.4] - 2026-08-05 (not published to npm)

### Added

- **Range Slider** (`range-slider`): dual-thumb slider for selecting a `[low, high]`
  value pair, built on `ng-primitives/slider`'s `NgpRangeSlider`. Reactive Forms and
  template-driven forms support via `ControlValueAccessor`.
- **Native Select** (`select/native-select.ts`, `VoltNativeSelect`) is now a documented,
  tested part of the public surface: a lightweight alternative to `volt-select` that
  applies to a real `<select>` element (`<select voltNativeSelect>`).

### Fixed

- **`VoltNativeSelect` had no forms support at all**: it wrapped a `<select>` inside its
  own component template, which prevents Angular's built-in native-select
  `ControlValueAccessor` from ever attaching — `[formControl]`/`[(ngModel)]` silently did
  nothing. Rewritten to match `ng-primitives`' own reference pattern: an attribute
  selector (`select[voltNativeSelect]`) applied directly to the native `<select>`, using
  a `@Directive` instead of a `@Component` (no template/view needed, consistent with
  `combobox-input.ts`/`avatar-image.ts`). Forms support now works for free via Angular's
  built-in accessor. Existed in source and was copied by `volt add select` before this
  fix, but was never exported, documented, or tested.
- **`VoltDropdownMenuItem` had no `disabled` input**: `hostDirectives: [NgpMenuItem]` had
  no `inputs` mapping, so `ngpMenuItemDisabled` was unreachable — a menu item could never
  be marked disabled. Added the input and guarded the component's own
  Enter/Space-to-click keyboard handling against it.
- **`VoltInputOtp`'s `disabled` input never reached the `NgpInputOtp` primitive**: the
  `hostDirectives` alias forwarded to a dead `isDisabled` binding that nothing ever set
  (the class's own same-named field is a `computed()`, not bindable). The native
  `<input>` was still correctly disabled through a separate binding, but the primitive's
  own disabled state (and therefore the OTP slots' click-to-focus guard) never engaged.
  Fixed the alias to `disabled`, matching the working pattern already used by
  `slider`/`radio-group`/`toggle-group`.
- Homepage test-count stat (`241`) was stale; updated to the current suite size (`264`).
- **CLI: shared library files never copied for `volt add`**: `utils.ts` and
  `form-control-state.ts` (imported by 14 of 41 components, including `button`,
  `checkbox`, `input`, `select`, and `switch`) were never tracked as dependencies,
  copied, or import-rewritten by `volt add`, so consumers received component files that
  imported a path that didn't exist in their project. The CLI now detects and copies
  these shared files and rewrites their import paths.
- **CLI: `sidebar`'s relative import to `tooltip` never rewritten**: `volt add sidebar`
  correctly copied its `tooltip` dependency but left the copied file's import pointing
  at the original `../../components/tooltip` source path instead of the sibling
  directory the CLI actually creates. Cross-component relative imports are now
  collapsed to the CLI's flat layout.
- Added a new CLI-driven consumer fixture (`e2e/consumer-cli/`,
  `pnpm test:e2e:consumer-cli`) that runs `volt init` + `volt add` for every component
  and builds the result, catching the two issues above; wired into CI alongside the
  existing npm-import consumer fixture.
- `volt init` now prints Tailwind CSS v4 setup guidance when it doesn't detect
  `tailwindcss` configured in the target project.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.8.4`.

## [0.8.3] - 2026-08-03

### Fixed

- Resolved v1 library readiness blockers across form controls, overlays and primitives:
  custom class merging, textarea auto-resize, search clear states, disabled styling,
  drawer escape handling, combobox/select object labels, OTP slot focus styles,
  resizable handle ARIA/pointer support, and SSR-safe date picker focused dates.
- Added accessible `meter` and `progress` label/value wrappers and documented the
  remaining upstream `ng-primitives` ARIA caveats for non-default ranges.
- Added regression coverage for the component behavior fixed in this patch.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.8.3`.

## [0.8.1] - 2026-08-02

### Fixed

- **Select dropdown mispositioning**: `volt-select-content` never bound `width:
var(--ngp-select-width)` (the CSS variable ng-primitives exposes so the dropdown can
  match the trigger's width — the sibling `combobox-dropdown` already does this
  correctly). Without it, the panel sized itself to its content (~128px) instead of the
  trigger's width, and floating-ui's default center-aligned `bottom` placement then
  anchored the panel's left edge to the trigger's horizontal center, pushing most of the
  panel outside the trigger's bounds. Fixed by binding the width (matching Combobox's
  pattern) and switching `NgpSelect`'s placement to `bottom-start`, which aligns by the
  trigger's left edge and doesn't depend on measuring the floating panel's width at all.
- **`VoltBadge` silently dropping custom classes**: the component computed its host
  `[class]` purely from `badgeVariants({variant})`, never merging in a caller-provided
  `class` attribute through `cn()`/`twMerge` (every other component with variants —
  `Button`, `Table*`, `Dialog`, etc. — does). A custom override like `text-background`
  ended up sitting in the DOM next to the variant's own `text-foreground` with no
  dedup; whichever utility Tailwind happened to generate later in the stylesheet won,
  independent of the caller's intent. Added a `class` input merged via `cn()`, matching
  the rest of the library.
- **Self-referential layout demos showing every sidebar item as "active"**: the Sidebar
  Layout and Admin Dashboard demo pages point every nav item at the same literal route
  (they're single-page mockups), so Angular's `routerLinkActive` matched all of them
  regardless of the `exact` input — every item rendered with the active/highlighted
  style simultaneously. Added a `queryParams` input to `VoltSidebarItem` (forwarded to
  `[queryParams]`, which Angular resolves as real query parameters, unlike embedding
  `?query=` directly in the `routerLink` string) and gave each non-current demo item a
  distinguishing value, so only the current item matches.
- **Tabs active indicator invisible in dark mode**: `data-[state=active]` used
  `bg-background`, which is _darker_ than the tab list's own `bg-muted` in the dark
  palette (background 0.05 vs muted 0.15 lightness) — the "active" tab rendered as a
  recessed patch rather than a raised one, distinguishable only by text color. Added a
  `border-input` border to the active state, which reliably contrasts against both the
  fill and the list background in every preset and mode.
- **Docs pages leaking a native browser tooltip across the whole content area**: the
  three docs shells (`Layouts`, `Components`, `Getting Started`) passed their `title` as
  a plain string attribute (`title="Layouts"`) to `<app-docs-page-shell>`. Angular
  applies a static string attribute to a matching component input _and_ leaves it as a
  literal DOM attribute — since `title` is a global HTML attribute, this made the
  browser show a native tooltip reading "Layouts"/"Components"/"Getting Started"
  anywhere you hovered inside that shell (nav sidebar and the entire demo/content pane),
  landing wherever the cursor happened to be. Switched to property binding
  (`[title]="'Layouts'"`), which binds only the component input.
- **Landing CTA section always inverting relative to the site theme**: the "Copy
  components into your project" section used `bg-foreground text-background`
  unconditionally, so in dark mode — where `--foreground` is light — it rendered as a
  bright section in the middle of an otherwise dark page, defeating the point of dark
  mode. Switched to `bg-muted`/`text-foreground`/`text-muted-foreground`, which respects
  whichever theme is active like the rest of the page. The terminal mockup inside it
  (intentionally always dark, `bg-black/40`) had its own text colored via
  `text-background/*`, which depended on the same inversion; changed to fixed
  `text-white/*` values since the terminal's background no longer flips with it.
- **Hero heading crowding descenders**: `tracking-[-0.055em]` and `leading-[0.98]` on
  the display heading were tight enough to crowd descenders (the 'y' in "you") against
  the line above at large viewport widths. Loosened to `tracking-[-0.02em]` /
  `leading-[1.05]`. Also added the `-webkit-background-clip`/`-webkit-text-fill-color`
  pair to the animated gradient-text style, which some WebKit versions require for
  `background-clip: text` to render at all during a `background-position` animation.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.8.1`.

## [0.8.0] - 2026-08-02

### Added

- Added `scripts/contrast-audit.mjs`: computes real WCAG contrast ratios (oklch -> linear
  sRGB -> relative luminance) for every semantic color pair across all 5 color presets x
  light/dark. `pnpm check:contrast` runs it; wired as a repeatable check, not a one-off.
- Added `scripts/docs-completeness-check.mjs` (`pnpm check:docs-completeness`): compares
  `public-api.ts` exports against source snippets, usage snippets, and demo pages.
- Added `scripts/generate-api-reference.mjs` (`pnpm generate:api-reference`): generates
  `src/app/lib/api-reference.generated.ts` from the actual component source (inputs,
  outputs, CVA variants) instead of hand-written tables that would drift.
- Added an **API Reference** section (inputs/outputs/variants) to every component demo
  page and the sidebar layout page, rendered by a new shared `<app-api-reference>`
  component.
- Added `/docs/customization`: editing a copied component, extending CVA variants,
  overriding classes with `cn()`, and when to reach for a theme preset instead.
- Added `/docs/migration-notes`: 0.x changes that actually require touching template
  code, sourced from this changelog.
- Added a Runtime API section, a Dark Mode Strategy section, and copy-paste templates
  for custom color and style presets to `/docs/themes`.
- Added `e2e/theme-presets.spec.ts`: drives the real header color/style pickers and
  dark-mode toggle on a live page and asserts computed tokens change.

### Fixed

- **Contrast**: fixed 67 color pairs across every preset that failed WCAG AA — buttons
  and status surfaces as low as 2.4:1 against their foreground text, and every preset's
  form-field border (`--input`) at ~1.1-1.4:1 against the page background (SC 1.4.11).
  Every fix is a hue/chroma-preserving lightness adjustment; brand identity is
  unchanged. All 130 checks (5 colors x light/dark x 13 pairs) now pass.
- **Theme drift**: `src/styles.css` carried a ~370-line hand-duplicated fork of every
  color and style preset, completely disconnected from
  `projects/volt/src/themes/` — the actual root cause of why the contrast bugs were
  invisible in the deployed docs site even after a library-side fix. Replaced it with
  `@import` of the same source files `@voltui/components/themes.css` ships.
- **SSR theme flash**: `provideVoltTheme()` read the global `document`, which is
  undefined during SSR, so its environment initializer silently no-op'd on the server.
  SSR consumers got default-theme HTML that flashed to their configured theme on
  hydration. Fixed by reading Angular's `DOCUMENT` injection token instead.
- **Docs-app theme flash**: the docs app's own saved theme (localStorage) was only
  applied from a component constructor, well after first paint. Added a synchronous
  inline script in `index.html`'s `<head>`, before any stylesheet, that applies it
  before the browser paints anything.
- Fixed the dialog demo page, which rendered raw `ng-primitives/dialog` directives with
  hand-duplicated Tailwind classes instead of the real `VoltDialog*` components, and
  showed a fabricated "Component Source" stub missing the real host classes entirely
  (no backdrop styling, no animation classes). Rewritten to use the real components,
  mirroring the (correct) drawer demo.
  - Added `DIALOG_SNIPPET`, `SIDEBAR_SNIPPET`/`SIDEBAR_USAGE`.
  - Moved `search`/`autofill`'s existing inline usage examples into the shared
    `snippets/usage.ts` convention every other component follows.
- Fixed the sidebar layout page's "Installation" section, which was an unfinished
  placeholder in Spanish pointing at a source path that doesn't exist
  (`src/app/layout/sidebar/`); replaced with proper Usage/Component Source panels.
- Fixed README.md's component count (said 40 in three places; the catalog table below
  it, and `public-api.ts`, both say 41).
- Fixed `scripts/generate-api-reference.mjs` truncating function-typed inputs
  (combobox's `compareWith`, `scrollToOption`, `itemLabel`, `trackByFn`) at nested
  commas and `=>` arrows in their type signatures.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.8.0`.
- Removed `test_tooltip.js`, `test_playwright.js`, `update.js` from the repo root
  (unrunnable/dead one-off scripts from early scaffolding).
- Moved `ANALOGJS_USAGE.md` and `ANGULAR_USAGE.md` into `docs/`.
- Dropped `@analogjs/content` and `front-matter` as direct dependencies — both are
  already transitive dependencies of `@analogjs/router`/`@analogjs/platform` and
  nothing imports them directly.

## [0.7.0] - 2026-07-29

### Added

- Added full-source coverage enforcement with ratcheted thresholds and made coverage part
  of CI and the release gate.
- Added behavior tests for date-picker, file-upload, listbox, navigation-menu, resizable,
  table and sidebar; the suite now covers every component family in the v1 surface.
- Added Reactive Forms support to listbox and input-OTP while retaining their existing
  model-binding APIs.
- Added Reactive Forms, disabled, touched, filtering and selection coverage for combobox.
- Added keyboard resizing and ARIA value semantics to resizable separators.
- Added security, contribution, pull-request, issue and dependency-update policies.

### Changed

- Fixed the v1 component surface: all 40 components are now either stable or beta, with no
  experimental entries remaining.
- Updated usage snippets to recommend Reactive Forms for combobox, date-picker, input-OTP
  and listbox.
- CI and automated releases now verify AI-doc synchronization, coverage, all publishable
  tarballs, docs E2E and the packaged consumer fixture before publishing.
- Added complete npm metadata for the components, CLI and MCP installer packages.
- Bumped the root package, `@voltui/components` and `@voltui/cli` to `0.7.0`.

### Fixed

- Added ARIA table, row-group, row, header and cell semantics to custom table elements.
- Propagated native and ARIA disabled state through file-upload, listbox and input-OTP.
- Corrected stale stability metadata in the docs application.
- Replaced outdated testing and contributing instructions with the current repository
  paths and quality gates.

## [0.6.0] - 2026-07-04

### Added

- Added shared Playwright overlay helpers for visible layout, Escape dismissal, outside-click dismissal, focus return, and focus trap checks.
- Expanded consumer e2e overlay coverage for popover outside click, dropdown keyboard navigation, tooltip hover/focus, dialog/drawer focus trap and focus return, nested overlays, and toast dismissal.
- Added overlay unit coverage for drawer, dropdown menu, popover, toast, and tooltip primitives.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.6.0`.
- Updated docs/demo select usage to prefer `[(value)]` model binding for `volt-select`.
- Updated `volt-dropdown-menu-item` to attach `NgpMenuItem` on the host so roving focus can register menu items correctly.
- Dropdown menu triggers now support keyboard opening with Enter and ArrowDown by default.
- Promoted dialog, drawer, dropdown-menu, popover, toast, and tooltip to beta in the component status matrix.
- Updated toast docs and snippets to use a stable `TemplateRef` query for Angular 21.

### Fixed

- Fixed `VoltSelect` declaring `valueChange` twice; `value = model(...)` now owns the generated `valueChange` output.
- Fixed keyboard-opened dropdown menus not moving focus to the first visible menu item.
- Fixed `volt-toast-close` so click, Enter, and Space dismiss the active toast.
- Fixed nested dropdown Escape handling in dialog demos by exposing `closeOnEscape` on `voltDialog`.

## [0.5.0] - 2026-07-04

### Added

- Added full Forms contract tests for `input`, `textarea`, `checkbox`, `radio`, `switch`, `toggle`, `toggle-group`, `slider`, and `select`.
- Added `ControlValueAccessor` support to `VoltRadioGroup` and `VoltToggleGroup`.
- Added template-driven forms smoke coverage for CVA-backed form controls.
- Added form-field tests for label association, hint/error wiring, and projected input/select/textarea controls.
- Added Reactive Forms usage snippets for promoted form controls.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.5.0`.
- Promoted form controls with the full CVA contract in `COMPONENT_STATUS.md`.
- Promoted `select` from experimental to beta now that its Forms contract is covered; overlay hardening remains scheduled separately.
- Kept `search` as a structural wrapper around `NgpSearch`; use `volt-input type="search"` for CVA-backed search inputs.

### Fixed

- Forms-driven disabled state now composes with attribute-driven disabled state for `radio`, `toggle-group`, and `slider`.
- CVA-backed controls now expose `aria-invalid="true"` when their Angular form control is invalid and touched.
- Radio and toggle-group items now inherit group-level disabled state.

## [0.4.0] - 2026-07-03

### Added

- Added shared component metadata for docs grouping and release stability labels.
- Added `stable`, `beta`, and `experimental` badges to the components index and sidebar.
- Added stability metadata to the generated CLI manifest.
- Added grouped `volt list` output with descriptions, `--status=<stable|beta|experimental>` filtering, and `--json`.
- Added `pack:lib`, `release:check`, and `release:minor` scripts for the minor release path.
- Added dedicated `variants.ts` files for CVA-based components so variant styling can be maintained separately from component behavior.

### Changed

- Bumped the root package, `@voltui/components`, and `@voltui/cli` to `0.4.0`.
- Updated README and component status guidance to recommend stable components while keeping all components available.
- Aligned component status labels around release confidence instead of hiding experimental components.
- Updated package dry-run scripts to use a repo-local npm cache so release checks do not depend on the user's global npm cache permissions.
- Updated docs source snippets and CLI manifest output to include component `variants.ts` files.

### Fixed

- `VoltButton` now defaults to `type="button"` and accepts an explicit `type` input for submit/reset usage.
- Button-like controls now render `type="button"` internally to avoid accidental form submissions.

## [0.2.0] - 2026-06-18

### Added

- Added `AGENTS.md` with project conventions and contribution guidelines for AI assistants.
- Added real Angular unit tests for `VoltButton`, `VoltCheckbox`, `VoltInput`, `VoltSwitch`, `VoltRadio`, `VoltTabs`, `VoltSlider`, `VoltSelect`, and `VoltDialog` using `@testing-library/angular` and `TestBed`.
- Added `cn()` utility in `projects/volt/src/lib/utils.ts` for merging Tailwind classes.
- CLI now copies components from the local filesystem instead of downloading from GitHub raw URLs.
- CLI now resolves and copies transitive component dependencies automatically.
- CLI now detects the project's package manager and prints the install command for runtime dependencies.
- CLI supports `--install` to install runtime dependencies automatically.
- CLI creates/updates an `index.ts` barrel file in the target directory.

### Changed

- Adopted a shadcn/ui-style architecture: components are intended to be copied into consumer projects and owned there.
- Removed embedded `styles:` CSS from components (`avatar`, `separator`, `progress`, `checkbox`, `switch`, `radio`, `select`, `slider`, `meter`) so they rely purely on Tailwind utilities.
- Refactored theme CSS to avoid recursive CSS variables: source tokens now use the `--volt-*` prefix (e.g. `--volt-shadow-sm`).
- Updated components to use Tailwind utilities directly (`shadow-lg`, `rounded-md`, `font-medium`, `bg-foreground`) instead of `var(--...)` escapes.
- Standardized all boolean inputs to use `booleanAttribute` transform (`disabled`, `readonly`, `required`, `multiple`, `trackPosition`, `showOnOverflow`, `useTextContent`).
- Refactored `VoltToast` and `VoltDialogContent` to use `class-variance-authority` / `cn()` consistently.
- Bumped root and CLI package versions to `0.2.0` to align with `@voltui/components`.
- Updated `tsconfig.spec.json` to include library component tests.
- Updated `README.md` and `CLI.md` to reflect the new shadcn-style workflow.

### Fixed

- Fixed CLI manifest generation to exclude `.spec.ts` and `.test.ts` files from component bundles.
- Corrected source-string tests that asserted the old `input(false)` and embedded-critical-styles patterns.

## [0.1.0] - 2026-06-07

### Added

- Initial alpha release of Volt UI component library
- 40+ accessible components built on ng-primitives
- CLI for adding components (`volt add`)
- MCP support for AI assistants (Claude, Cursor, Copilot, VS Code, Windsurf)
- Dark mode and theming system with 5 colors × 5 styles (25 presets)
- Documentation site powered by AnalogJS with SSR
- Layout showcase pages (admin, analytics, chat, kanban, etc.)
- CI/CD pipeline with GitHub Actions + Cloudflare Pages deploy
- ESLint flat config, Prettier, Husky, and lint-staged

### Changed

- Unified file naming: removed `.component` suffix from all component files for consistency
- `package.json`: moved `@types/node` to devDependencies, removed `node` and `cva` from production dependencies
- `wrangler.toml`: aligned build output directory with CI (`dist/analog/public`)

### Fixed

- Corrected package version from `0.0.0` to `0.1.0`
- Added `engines` requirement (`node >= 20`, `pnpm >= 9`)
