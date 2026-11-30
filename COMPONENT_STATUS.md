# Component Status

Volt UI is stable (the current version is the one in `packages/volt/package.json`; it is not repeated here). Status labels describe the current confidence level for the copy-paste workflow, not a permanent promise — a `beta` label means more hardening may land in a minor release, not that the API can break outside a major.

> Naming note: this is the independent Angular Volt UI project under `@voltui`, not PrimeVue Volt UI.

## Status Labels

- **stable**: recommended for production use; API and behavior are settled, with meaningful tests and docs. Every 1.0 component is stable.
- **beta**: usable, but may still need more form, keyboard, accessibility, or edge-case coverage before moving to stable. Reserved for components added after 1.0.
- **experimental**: reserved for future previews whose API or behavior may still change; not currently used.

## Release Groups

- **Stable**: every 1.0 component. The 1.0 surface ships entirely stable.
- **Beta**: none. `spinner` (added in 1.1) and `empty-state` (added in 1.2) were promoted to stable in the
  release after 1.4.0 against the acceptance bar below. `alert` (added in 1.1) was promoted in 1.3. The
  promotion rests on verification, not adoption: Agentyx and ForgeCMS still ship their own spinner and empty
  panel from before 1.1/1.2, so no external production use is claimed for either.
- **Where this is written.** The status column below is the only hand-maintained copy. `cli/generate-manifest.js`
  reads it (so `volt list --status=stable` and the MCP server agree) and `src/app/lib/product-facts.spec.ts`
  fails if the docs catalog disagrees.
- **Experimental**: none.

## Table

| Component       | Status | Forms support             | Keyboard support                                | Overlay/focus behavior                                                                   | Docs | Tests               |
| --------------- | ------ | ------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------- | ---- | ------------------- |
| accordion       | stable | n/a                       | arrows, Home/End between headers; Enter/Space   | n/a                                                                                      | yes  | unit                |
| alert           | stable | n/a                       | n/a (static content)                            | opt-in `role="status"` / `"alert"`                                                       | yes  | unit + e2e consumer |
| autofill        | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit                |
| avatar          | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit                |
| badge           | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit                |
| breadcrumbs     | stable | n/a                       | link semantics                                  | n/a                                                                                      | yes  | unit                |
| button          | stable | n/a                       | native button; `voltButton` on `<button>`/`<a>` | focus-visible styles                                                                     | yes  | unit + e2e consumer |
| card            | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit + e2e docs     |
| checkbox        | stable | full CVA contract         | via ng-primitives                               | focus-visible styles                                                                     | yes  | unit                |
| combobox        | stable | full CVA contract         | via ng-primitives                               | dropdown keyboard/focus covered                                                          | yes  | unit                |
| date-picker     | stable | full CVA contract         | arrows/Enter covered; full-date day names       | single and range selection, pointer cursor covered in e2e                                | yes  | unit + e2e          |
| dialog          | stable | n/a                       | Escape covered in e2e                           | trigger, controlled and service-opened dialogs: focus trap/return, outside click covered | yes  | unit + e2e          |
| drawer          | stable | n/a                       | Escape covered in e2e                           | focus trap/return, outside click covered                                                 | yes  | unit + e2e          |
| dropdown-menu   | stable | n/a                       | Arrow/Home/End/Enter covered                    | Escape, outside click, focus covered                                                     | yes  | unit + e2e          |
| empty-state     | stable | n/a                       | n/a (static content)                            | plain content, no live-region role                                                       | yes  | unit + e2e          |
| file-upload     | stable | output-based API          | native input behavior                           | real-browser drag/drop covered                                                           | yes  | unit + e2e          |
| form-field      | stable | projected-control wiring  | label/description semantics                     | n/a                                                                                      | yes  | unit                |
| input           | stable | full CVA contract         | native input                                    | focus-visible styles                                                                     | yes  | unit + e2e docs     |
| input-otp       | stable | full CVA contract         | typing/paste/pattern covered                    | per-slot active and caret covered                                                        | yes  | unit                |
| listbox         | stable | full CVA contract         | Arrow/Enter via ng-primitives                   | active option covered                                                                    | yes  | unit                |
| meter           | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit + e2e consumer |
| native-select   | stable | native `<select>` element | native select                                   | n/a                                                                                      | yes  | unit                |
| navigation-menu | stable | n/a                       | Enter/Escape and focus return covered in e2e    | submenu open/swap covered; four `variant`s, `contained` layout                           | yes  | unit + e2e          |
| pagination      | stable | n/a                       | native buttons/links                            | focus-visible styles                                                                     | yes  | unit                |
| popover         | stable | n/a                       | Escape covered in e2e                           | open/close/position covered                                                              | yes  | unit + e2e          |
| progress        | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit + e2e consumer |
| radio           | stable | full CVA contract         | via ng-primitives                               | focus-visible styles                                                                     | yes  | unit                |
| range-slider    | stable | full CVA contract         | via ng-primitives                               | focus-visible styles                                                                     | yes  | unit                |
| resizable       | stable | n/a                       | arrow keys on both axes covered                 | separator exposes ARIA value                                                             | yes  | unit                |
| search          | stable | structural wrapper        | native input                                    | focus-visible styles                                                                     | yes  | unit                |
| select          | stable | full CVA contract         | via ng-primitives                               | listbox Escape covered in e2e                                                            | yes  | unit + e2e          |
| separator       | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit + e2e consumer |
| sidebar         | stable | n/a                       | native links and Escape                         | tooltip dependency covered                                                               | yes  | unit + manifest     |
| skeleton        | stable | n/a                       | n/a                                             | n/a                                                                                      | yes  | unit                |
| slider          | stable | full CVA contract         | via ng-primitives                               | focus-visible styles                                                                     | yes  | unit + e2e consumer |
| spinner         | stable | n/a                       | n/a                                             | decorative by default, status when named                                                 | yes  | unit + e2e          |
| switch          | stable | full CVA contract         | via ng-primitives                               | focus-visible styles                                                                     | yes  | unit + e2e consumer |
| table           | stable | n/a                       | ARIA table semantics                            | n/a                                                                                      | yes  | unit                |
| tabs            | stable | n/a                       | via ng-primitives                               | own roving group; a tabset nested in a panel stays independent                           | yes  | unit + e2e consumer |
| textarea        | stable | full CVA contract         | native textarea                                 | focus-visible styles                                                                     | yes  | unit                |
| theme           | stable | n/a                       | n/a                                             | document-level theme state; `voltTheme` scopes one container                             | yes  | unit                |
| toast           | stable | n/a                       | close control covered                           | `VoltToastService` + pause and keyboard dismissal covered                                | yes  | unit + e2e          |
| toggle          | stable | full CVA contract         | via ng-primitives                               | focus-visible styles                                                                     | yes  | unit                |
| toggle-group    | stable | full CVA contract         | via ng-primitives                               | own roving group (also in a tab panel); single mode tabs in on the selected item         | yes  | unit                |
| toolbar         | stable | n/a                       | arrow-key focus movement covered                | roving focus via primitive                                                               | yes  | unit                |
| tooltip         | stable | n/a                       | hover/focus/Escape/blur covered                 | aria-describedby and position covered                                                    | yes  | unit + e2e          |

## What `stable` was verified against

Every component meets the same bar: a frozen public API, a unit spec exercising its own
contract rather than Angular's (for form controls that means asserting the DOM reflects
what the form wrote, not just that `FormControl.value` changed), and — for overlays —
Escape, outside-click, focus-return and positioning covered by the Playwright consumer
suite in `e2e/consumer.spec.ts`.

The last five components were closed out by fixing real defects the old tests were
shaped around, not by relabeling:

| Component         | What was actually wrong                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| `date-picker`     | `[formControl]` was disconnected in both directions; now covered by calendar tests |
| `file-upload`     | Drag/drop now driven by a real `DataTransfer` in `e2e/file-upload.spec.ts`         |
| `input-otp`       | `NgpInputOtpInput` was never imported, so no slot ever filled                      |
| `navigation-menu` | Submenu open/swap/Escape had no coverage; only static markup was asserted          |
| `resizable`       | A handle inside a vertical group resized horizontally                              |

## Promotion from beta: the acceptance bar

A `beta` component becomes `stable` only when every row holds, each with a test or a build that would fail
if it stopped holding. Spinner and Empty State were measured against it:

| Criterion                        | Spinner                                                                                                     | Empty State                                                                                        |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Public API unchanged since added | `size`, `label`, `class` — as in 1.1                                                                        | `class`, `[slot=icon]`, `[slot=actions]`, title, description — as in 1.2                           |
| Contract asserted on the DOM     | decorative vs `role="status"`, one status across label changes, sizes, class override (`spinner.spec.ts`)   | order, optional parts, no role / live region, class override, wrapping (`empty-state.spec.ts`)     |
| Real browser, computed styles    | stroke is `currentColor`, sizes differ, keeps spinning slower under reduced motion (`e2e/contracts/polish`) | no overflow with unbroken text at 320 px / 400 % and 200 % zoom; actions focus in order (`polish`) |
| Accessibility                    | hidden when decorative; one polite status when named; never sets `aria-busy`                                | content, not an alert; title is not a heading so the page owns the outline                         |
| Package consumer                 | `e2e/consumer` catalog + admin workflow, built from the packed tarball (Angular 21.2 and 22)                | same                                                                                               |
| CLI copy-and-own                 | `e2e/consumer-cli` copies and compiles `ui-spinner` with no docs-app import                                 | same, `ui-empty-state` in the CLI admin workflow                                                   |
| Themes                           | `currentColor` only; painted in the five reference palette × style × scheme combinations                    | semantic tokens only; spacing follows density (`gap-inset-md`, `p*-inset-lg`)                      |
| SSR / hydration                  | no browser API; rendered by `pnpm check:ssr` on its docs page                                               | same                                                                                               |
| Documentation                    | docs page with description and usage notes in en/es/uk; Storybook page                                      | same                                                                                               |
| Known blockers                   | none                                                                                                        | none (long unbroken words overflowed at 320 px — fixed with `wrap-anywhere` before promotion)      |

## Ongoing hardening policy

- A component only becomes `stable` once its own contract is asserted against the DOM — a test that only round-trips a `FormControl` proves nothing about the component.
- Keep any future `beta` component at `beta` until its remaining browser-level caveats are covered — moving to `stable` never happens as part of a patch that also changes behavior.
- Move CVA controls to `stable` only after Reactive Forms disabled/write/change/touched behavior is covered.
- Keep component source copyable without hidden docs-app dependencies.
- Keep CLI overwrite behavior explicit and conservative.
- Document any known accessibility caveats per component before marking `stable`.

## Headless backends

Generated from the source by `cli/lib/backend-support.js` (see `docs/headless-backends.md`). The status column above
is the ng-primitives default; Quartz is experimental.

<!-- backend-support:start — generated by scripts/generate-backend-support.mjs; edit cli/lib/backend-support.js inputs, not this table -->

45 families: 20 with a Quartz implementation, 11 shared (no headless engine), 14 ng-primitives only.

| Family          | Quartz                           | Why                                                                                                   |
| --------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| accordion       | Quartz implementation            | Quartz implementation in lib/quartz/accordion                                                         |
| alert           | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| autofill        | ng-primitives only               | imports ng-primitives/autofill                                                                        |
| avatar          | Quartz implementation            | Quartz implementation in lib/quartz/avatar                                                            |
| badge           | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| breadcrumbs     | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| button          | Quartz implementation            | Quartz implementation in lib/quartz/button                                                            |
| card            | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| checkbox        | Quartz implementation            | Quartz implementation in lib/quartz/checkbox                                                          |
| combobox        | ng-primitives only               | imports ng-primitives/combobox, ng-primitives/portal                                                  |
| date-picker     | ng-primitives only               | imports ng-primitives/date-picker, ng-primitives/date-time                                            |
| dialog          | Quartz implementation            | Quartz implementation in lib/quartz/dialog                                                            |
| drawer          | ng-primitives only               | imports ng-primitives/dialog                                                                          |
| dropdown-menu   | Quartz implementation            | Quartz implementation in lib/quartz/dropdown-menu                                                     |
| empty-state     | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| file-upload     | ng-primitives only               | imports ng-primitives/file-upload                                                                     |
| form-field      | Quartz implementation            | Quartz implementation in lib/quartz/form-field                                                        |
| input           | Quartz implementation            | Quartz implementation in lib/quartz/input                                                             |
| input-otp       | ng-primitives only               | imports ng-primitives/input-otp                                                                       |
| listbox         | Quartz implementation            | Quartz implementation in lib/quartz/listbox                                                           |
| meter           | Quartz implementation            | Quartz implementation in lib/quartz/meter                                                             |
| navigation-menu | ng-primitives only               | imports ng-primitives/navigation-menu, ng-primitives/portal                                           |
| pagination      | Quartz implementation            | Quartz implementation in lib/quartz/pagination                                                        |
| popover         | ng-primitives only               | imports ng-primitives/popover, ng-primitives/portal                                                   |
| progress        | ng-primitives only               | imports ng-primitives/progress                                                                        |
| radio           | Quartz implementation            | Quartz implementation in lib/quartz/radio                                                             |
| range-slider    | ng-primitives only               | imports ng-primitives/slider, ng-primitives/common                                                    |
| resizable       | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| search          | Quartz implementation            | Quartz implementation in lib/quartz/search                                                            |
| select          | Quartz implementation            | Quartz implementation in lib/quartz/select                                                            |
| separator       | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| sidebar         | Quartz implementation            | Quartz implementation in lib/quartz/sidebar                                                           |
| skeleton        | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| slider          | ng-primitives only               | imports ng-primitives/slider, ng-primitives/common                                                    |
| spinner         | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| switch          | Quartz implementation            | Quartz implementation in lib/quartz/switch                                                            |
| table           | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| tabs            | Quartz implementation            | Quartz implementation in lib/quartz/tabs                                                              |
| textarea        | ng-primitives only               | imports ng-primitives/textarea, ng-primitives/utils, ng-primitives/form-field                         |
| theme           | shared (engine-free, one source) | no headless engine in its closure                                                                     |
| toast           | ng-primitives only               | imports ng-primitives/toast                                                                           |
| toggle          | Quartz implementation            | Quartz implementation in lib/quartz/toggle                                                            |
| toggle-group    | Quartz implementation            | Quartz implementation in lib/quartz/toggle-group                                                      |
| toolbar         | ng-primitives only               | imports ng-primitives/toolbar, ng-primitives/common, ng-primitives/roving-focus, ng-primitives/button |
| tooltip         | Quartz implementation            | Quartz implementation in lib/quartz/tooltip                                                           |

<!-- backend-support:end -->
