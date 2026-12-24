# Plan 27 — Composite controls and real-world form reliability (Volt 1.8.0)

**Status:** partially implemented on `feat/volt-1.8-composite-form-reliability`, PR open, **not merged**. Sections marked
_not done_ are not done; nothing below is claimed beyond the evidence listed.
**Base:** `main` @ `2d1bf64e` (PR #331), `@voltui/components` / `@voltui/cli` 1.7.0 on npm, `@voltui/agent` 0.7.1,
published `@quartz-headless/*` 0.19.0, ng-primitives 0.132. Quartz stays experimental, stage 1; ng-primitives stays the default.

## 1. P0 — the Firefox Combobox failure (Actions run 50317633053)

**Symptom.** `quartz admin application › search, edit, validate, fail, retry, persist, cancel and delete`, Firefox, Quartz
backend on Angular 21.2.0: after `City.fill('vie')` and a click on _Vienna_ the input kept `vie`, the popup stayed open
(`aria-expanded="true"`).

**It is not a flaky test and not a Quartz defect.** Evidence:

1. The same commit (`2d1bf64e`) passed on `push` (run 50312197339, 30 minutes earlier) and failed on `workflow_dispatch`.
   The code did not change; the timing did.
2. The fixture answers a search 150 ms after the keystroke and, meanwhile, shows the previous list (all eight cities). The
   answer shrinks the list and _Vienna_ moves up by ~200 px. A browser dispatches `click` only when the press and the
   release hit the same element; a press that starts on _Vienna_ and is released after the answer lands on whatever is now
   under the pointer, so no `click` reaches the option and Quartz (which selects on `click`) correctly chooses nothing.
3. Reproduced deterministically on the packed Angular 21.2.0 fixtures by holding the button down across the answer
   (`mouse.down()`, wait for the list to shrink, `mouse.up()`): `input = "vie"`, `aria-expanded = "true"`, `Vienna` moved
   611 → 413 px. The **same** result on ng-primitives (default backend) and in Chromium and Firefox. With a bare `click()`
   the race is a few hundred microseconds wide; Firefox's input dispatch and a loaded CI runner make it reachable (once
   in three browsers × four apps × one run). 15 unloaded repeats and 24 repeats under 8 busy loops did not hit it, which
   is why it looked like a flake.
4. Ownership: **consumer fixture/test synchronization** (a press on a list that is still being replaced). No Volt or
   Quartz change is warranted: dropping the click is correct DOM behaviour, the typed text and the model are intact, and
   no event is duplicated.

**Fix.** `e2e/quartz-consumer/admin.spec.ts` waits for the observable settled state (`option` count is 1) before pressing,
instead of racing the 150 ms timer. No sleep, no longer timeout, no retry. The race itself is now a regression test on all
four apps (`a press interrupted by search results chooses nothing; the settled list chooses`): it asserts that an
interrupted press selects nothing, loses no text, leaves the list open, emits no error, and that the same option pressed on
the settled list is chosen. Verified in Chromium and Firefox against the Angular 21.2.0 packed fixtures.

## 2. Combobox differential audit

New `packages/volt/testing/combobox-contract.ts`, run against both engines by
`quartz/ngp-and-quartz-combobox.spec.ts` (**30 tests, 15 per engine**, jsdom): named combobox and a resolving
`aria-activedescendant` / `aria-controls`; local narrowing keeps the typed text and emits `queryChange` once per keystroke
without touching the model; choosing commits the label and the model once, closes, and is _not_ a query; programmatic
`setValue` and `reset` show/clear the label without a query or a second change; disabled control; keyboard
(ArrowDown/Enter/Escape); closing restores the selected label over typed text; empty result announced in the polite live
region; Tab closes; `filterMode="manual"` renders exactly what is supplied, announces loading then the count, tolerates
out-of-order results (the application's last answer wins), `compareWith` with object values, a selection that outlives
new results; multiple selection toggles and stays open.

Outcome: all 30 pass on both engines. The one real difference found is already recorded (`docs/headless-backends.md`,
"Combobox"): in single mode `aria-selected` is on the highlighted option with Quartz (APG) and on the chosen one with
ng-primitives; Volt's `data-selected` marks the chosen option on both, and the contract asserts that hook.

**Not done:** caret position and IME (not observable in jsdom; Quartz 0.19 keeps text and caret, covered by the existing
browser contracts), a virtualized Combobox inside a scrolling form beyond the existing admin test, error state of a remote
search (Volt has no error API: the application owns it), native screen-reader behaviour.

## 3. Composite forms and overlays — _mostly not done_

The existing admin consumer already crosses Select, virtualized Select/Combobox, async Combobox, Drawer, Dialog, Menu,
validation, failed save/retry, focus restoration, keyboard-only use and 320/390/1280 px, on both engines and both
distribution modes. This plan added only the interrupted-press regression. **Not done:** nested dropdown menus inside the
drawer, Popover with form fields, rapid open/close/switch stress, route navigation with open overlays. No defect was
reproduced here, and none is claimed fixed.

## 4. Toast

Two cases added to the shared toast contract (`overlays-contract.ts`), run on both engines: stacked notifications each
keep their own close control, the failure is the only `alert` and leaves alone; **a notification that holds keyboard focus
does not expire**.

**Defect found and fixed (default entry).** The second failed on ng-primitives: its timer pauses on hover (`expanded`)
and swipe only, so a keyboard user focused inside a notification lost it after `duration` (WCAG 2.2.1). The Quartz entry
already paused on focus. `VoltToast` now holds the timer while focus is inside and restarts it, for its full duration,
when focus leaves (moving between its own controls does not count), through ng-primitives' public `restart()`.

Quartz 0.19 makes a notification with `actions` stay until dismissed unless the caller sets a duration. Volt has no
`actions` option and always passes a duration, so that behaviour is **not exposed**; interactive content comes from
`showTemplate()` and is held by the focus rule above. No second lifecycle system was added.

**Not done:** notification update (Volt has no update API), cleanup across router navigation (the 50-toast leak test in
`two-engine-toast.spec.ts` covers destruction, not routes), async form success/failure end to end (the admin test
already asserts _Customer saved_ appears and a failed save is an inline alert).

## 5. Adapter ownership and Quartz handoff

See `docs/headless-backends.md`, "Plan 27". Quartz: no new upstream defect. Volt adaptations touched: none removed (no
evidence), one added to the _default_ entry for ng-primitives (above).

## 6. Verification record

See the PR description for the exact commands and what could **not** be reproduced locally (Angular 22, WebKit, the full
consumer matrix, SSR/hydration, visual parity, Storybook, Recipes/SEO were not all run; the authoring host was under
sustained external load). Accessibility evidence in this plan is **automated DOM/ARIA assertions and browser interaction
tests only**: no VoiceOver, NVDA or other native assistive-technology run, and no manual human verification was performed.

## 7. Release

1.8.0 for `@voltui/components` and `@voltui/cli` (next free minor on npm: 1.7.0 is `latest`); `@voltui/agent` unchanged
(0.7.1: no change to its content). Nothing was published from the branch.
