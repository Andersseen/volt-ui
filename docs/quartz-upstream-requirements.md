# What Volt needs from Quartz Headless

Written for Quartz's maintainers, against the published `@quartz-headless/core` and `@quartz-headless/primitives`
**0.20.0** (the newest release on 2026-12-23). Quartz is not changed from this repository. No date is assumed for a 1.0.

**Blocks v2** means Volt cannot make Quartz its default backend without it. The verdict per family is in the
[parity matrix](headless-backends.md#parity-matrix); what else v2 needs is in [v2-quartz-readiness.md](v2-quartz-readiness.md).

| #   | Component                               | Missing                                        | Priority | Blocks v2 |
| --- | --------------------------------------- | ---------------------------------------------- | -------- | --------- |
| 1   | Menu in a modal Dialog                  | Escape closes one layer                        | P0       | yes       |
| 2   | Every directive Volt hosts              | A supported way to supply an input from code   | P0       | yes       |
| 3   | Whole package                           | A stability statement                          | P0       | yes       |
| 4   | Tabs, Accordion, Listbox                | Ids that can be set                            | P1       | yes       |
| 5   | Whole package                           | Typings that admit the `null` the code takes   | P1       | no        |
| 6   | Navigation Menu                         | Focus and value for link-only items            | P1       | no        |
| 7   | Tooltip, Popover, Menu, Navigation Menu | Cooldown, context, tracking, component content | P1       | decision  |
| 8   | Combobox                                | Filtering and first option left to the host    | P2       | no        |
| 9   | Combobox                                | Home and End as a choice                       | P2       | no        |
| 10  | Overlays                                | A placed first frame                           | P2       | no        |
| 11  | Toolbar                                 | Focusable disabled buttons                     | P2       | no        |
| 12  | Overlays                                | The remaining position options                 | P3       | no        |

## 1. Escape on a hover-opened menu closes the Dialog too

- **Missing:** with focus on another control of a modal Dialog, one Escape closes the hover-opened menu and the Dialog.
  Reported as [quartz#92](https://github.com/Andersseen/quartz/issues/92), open.
- **Workaround in Volt:** none. It would mean a second Escape handler beside Quartz's.
- **Recommended contract:** one stack of dismissible layers per document; only the topmost handles Escape.
- **Expected:** the menu closes and the Dialog stays; a second Escape closes the Dialog.
- **Acceptance:** `e2e/contracts/two-engine-scheduling.spec.ts` ("Escape on a hover-opened menu in a dialog") with the
  Quartz exception removed, in Chromium, Firefox and WebKit.

## 2. Supplying a directive's input from code

- **Missing:** Volt's components host Quartz directives and compute their inputs (from Forms, from a parent, from a
  default). `hostDirectives` can only forward a template binding, so there is no public way to pass a computed value.
- **Workaround:** `overrideQuartzInput` (`packages/volt/src/lib/quartz-ids.ts`) replaces the directive's input signal
  with one of Volt's. It is typed against the directive and throws in development when the field is gone, and
  `quartz-bridge.spec.ts` fails on any other write. It still depends on fields being replaceable at runtime. Used by Date
  Picker, Dropdown Menu, Listbox, Meter, Navigation Menu, Pagination, Popover, Progress, Range Slider, Select, Slider
  and Tooltip.
- **Recommended contract:** either behaviour factories that take signals
  (`createPagination({ pageCount: Signal<number>, … })`) or a documented, typed `configure(inputs: { …: Signal })` on each
  directive, called in an injection context.
- **Expected:** the supplied signal is the input: it wins over the default, is read lazily, and works during SSR.
- **Acceptance:** `quartz-bridge.spec.ts` passes with `overrideQuartzInput` deleted; both engines' contracts still pass.

## 3. A stability statement

- **Missing:** 0.x with no word on what a minor may break. Volt pins `^0.20.0` and tests each release by hand.
- **Workaround:** the pin, the bridge's assertions, and the packed-consumer checks.
- **Recommended contract:** a list of the stable entry points, a deprecation period of at least one minor, and a supported
  Angular range per release line.
- **Acceptance:** two consecutive Quartz releases with no Volt contract regression (stage 3 in `headless-backends.md`).

## 4. Ids that can be set

- **Missing:** `id`, `panelId` and `labelId` are read-only on Tabs, Accordion and Listbox parts. Volt's ids are its public
  contract (`volt-*`, unique for package and copy in one page, stable through hydration).
- **Workaround:** `replaceQuartzIds` replaces the fields.
- **Recommended contract:** an `id` input on every part that has one, or one injectable id generator.
- **Acceptance:** the id contracts of `lib/quartz/ngp-and-quartz*.spec.ts` and the hydration check of
  `scripts/check-quartz-consumer.mjs` pass without `replaceQuartzIds`.

## 5. Typings that admit `null`

- **Missing:** the declarations are compiled without `strictNullChecks`, so `null` disappears from types whose code handles
  it: Date Picker and range `min` / `max`, Popover `overlayAnchor`, Progress `value` and `ariaValueText`, Select
  `virtualSelection`, Tooltip `qzTooltip`.
- **Workaround:** the bridge accepts `ValueOf<Field> | null`.
- **Recommended contract:** compile the published declarations with `strict`.
- **Acceptance:** `| null` removed from `overrideQuartzInput`, `pnpm build:lib` clean.

## 6. Navigation Menu: link-only items and the open value

- **Missing:** a link-only item sends focus to an element that cannot take it, and the `value` model cannot hold "nothing
  open" from a consumer's `null`.
- **Workaround:** Volt redefines `NavigationMenuItem.element` (the only direct write the bridge spec allows) and wraps the
  model.
- **Recommended contract:** the item focuses its registered trigger or link; `value` is `string | null`.
- **Expected:** Left and Right reach link-only items in order; `null` closes the menu.
- **Acceptance:** the Navigation Menu contract with both workarounds removed.

## 7. Overlay inputs the default backend has

- **Missing:** `cooldown` (Tooltip, Popover, Menu, Navigation Menu), a template `context` (Popover, Menu), `trackPosition`
  and `position` (virtual anchor; Tooltip, Popover), `showOnOverflow` and `useTextContent` (Tooltip), and a component type
  as content.
- **Workaround:** none; a template that sets one does not compile with the Quartz entry. Alternatives per input:
  `packages/volt/src/lib/quartz/migration-inventory.json`.
- **Recommended contract:** `cooldown` in milliseconds shared by a group of triggers; `context` as an object for the
  template outlet; an `anchor` that accepts a virtual element (`getBoundingClientRect()`).
- **Expected:** the default entry's documented behaviour.
- **Acceptance:** the input's row removed from `contract-exceptions.json` and `migration-inventory.json`, and
  `pnpm check:backend-migration` green.
- **Decision:** v2 either has these or drops them from Volt's shared API. That is Volt's owner's call, not a Quartz defect.

## 8. Combobox: filtering and the first active option

- **Missing:** the default filter runs again over a list Volt already filtered, and opening activates the first option
  instead of the selected one. A single selection is also cleared when the typed text stops matching it.
- **Workaround:** a `keepEvery` filter, `activateSelection()` after opening, and Volt's own value for Forms.
- **Recommended contract:** `filter: false`; opening activates the selection, else the first enabled option; clearing on
  typing is opt-in.
- **Acceptance:** `coverage-contract.ts` (Combobox) with the three workarounds removed.

## 9. Combobox: Home and End

- **Missing:** Home and End always move the caret of the editable input. That is a valid ARIA pattern, but ng-primitives
  moves through the list, and an application cannot choose.
- **Workaround:** none; Ctrl+Home and Ctrl+End work on both and are documented.
- **Recommended contract:** `homeEndKeys: 'caret' | 'list'`, default `'caret'`.
- **Acceptance:** `two-engine-hardening.spec.ts` with plain Home and End under `'list'`.

## 10. The first frame of an overlay

- **Missing:** an overlay is placed one animation frame after it is mounted (at `opacity: 0`), and a tooltip that is not
  `max-content` wraps to the width left where it was created.
- **Workaround:** `w-max` on the tooltip.
- **Recommended contract:** measure and place before the first paint.
- **Acceptance:** `two-engine-anchor.spec.ts` without `w-max`; no frame with an unplaced box.

## 11. Toolbar: focusable disabled buttons

- **Missing:** a disabled toolbar button always leaves the roving focus order. ng-primitives takes `disabled="soft"`.
- **Workaround:** none.
- **Recommended contract:** `disabledInteractive`: `aria-disabled`, focusable, inert.
- **Acceptance:** the `voltToolbarButton.disabled` exception removed and its contract row run on both engines.

## 12. Position options

- **Missing:** `alignmentAxis` in `offset`; a limiter in `shift`; options of `flip` beyond `padding` and
  `fallbackPlacements`; `scrollBehavior: 'block'`; Date Picker render directives equivalent to the default entry's.
- **Workaround:** Volt narrows the types, so an unsupported option does not compile.
- **Recommended contract:** add `alignmentAxis` and `block`; the rest is not needed.
- **Acceptance:** the narrower types widened, `pnpm check:backend-migration` green.
