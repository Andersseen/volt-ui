# Manual assistive-technology checklist

**Status: NOT TESTED with assistive technology.** No screen-reader session has been run for the 1.4
verification or for plan 08 (2026-11-27): no VoiceOver, NVDA or TalkBack session was available to the
agent that implemented it, and simulated output is not evidence. Plan 13 (2026-12-03) added rows 19–21;
no session was run for them either, nor for rows 22–27 (plan 14), 28 (plan 15, 2026-12-04) or 29–31 (plan 21,
2026-12-11). Rows 32–36 were added by plan 22, 37–38 by plan 23 and 39–44 by plan 24 (2026-12-12), and no session
was run for any of them. Rows 45–47 were added by plan 29 (2026-12-23), also without a session. **All 47 rows are open.** Rows are numbered by identity, not by position;
`scripts/manual-a11y-checklist.spec.mjs` fails when the count above and the rows below disagree. Automated
evidence (axe, ARIA assertions, keyboard and focus in three browser engines) is in
[`headless-contract-verification.md`](headless-contract-verification.md); it does not replace this.

Run each row with **both** backends — the Quartz consumer fixture serves the same page for each
(`node scripts/check-quartz-consumer.mjs 22 --keep`, then serve `app/dist/primitives/browser` and
`app/dist/quartz/browser` from the kept folder with `node scripts/serve-static.mjs <dir> <port>`). For the
other families use `pnpm test:e2e:contracts` fixtures (`/contracts.html#<fixture>`) or voltui.dev.

Pairs to cover at least once: **VoiceOver + Safari** (macOS), **NVDA + Firefox** (Windows), and
**TalkBack + Chrome** (Android) for one form and one overlay. Record the tester, date, AT and browser
versions, backend, and PASS / FAIL with a sentence per failure.

| #   | Component   | Steps                                                                       | Expected announcement / behaviour                                                                                                                                 |
| --- | ----------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Checkbox    | Tab to "Accept terms", Space, then to "Mixed box" and Space                 | "Accept terms, checkbox, not checked" → "checked"; mixed is announced as "mixed" / "half checked" before activation                                               |
| 2   | Switch      | Tab to "Notifications", Space                                               | Role switch (or toggle button), state on/off changes once per press                                                                                               |
| 3   | Toggle      | Tab to "Bold", Space then Enter                                             | "toggle button, pressed / not pressed"; disabled toggle is announced dimmed or skipped                                                                            |
| 4   | RadioGroup  | Tab into "Fruit", arrow keys                                                | Group name read on entry; "Pear, radio, checked, 2 of 3"; arrows select and announce the new radio only                                                           |
| 5   | ToggleGroup | Tab into "Alignment" (single) and "Format" (multiple)                       | Single: radio-like "checked"; multiple: "pressed" per item; arrows move without selecting                                                                         |
| 6   | Tabs        | Tab into "Account sections", arrows; then "Manual sections", arrows + Enter | "tab, selected, 1 of 3"; panel is reachable with Tab and named after its tab; manual mode selects only on Enter/Space                                             |
| 7   | Accordion   | Tab to "Shipping", Enter; browse with the virtual cursor                    | "button, collapsed/expanded"; the region "Shipping" exists only while open; closed content is never read                                                          |
| 8   | Listbox     | Tab to "Stack", arrows, Space; "Tags" (multiple)                            | Active option announced with selection state; group "Frameworks" named; multiselectable announced for Tags                                                        |
| 9   | Select      | Tab to "Meta framework", Enter, arrows, Enter; Escape                       | "combobox, collapsed, nuxt"; options announced with selected state and position; after choosing, focus and announcement return to the combobox with its new value |
| 10  | Dialog      | Open, Tab around, Escape                                                    | Dialog role and title announced on open; focus trapped; focus returns to the opener                                                                               |
| 11  | Toast       | Trigger a success and an error toast                                        | Success is announced politely, error assertively, each exactly once                                                                                               |
| 12  | Form field  | Leave "Workspace" empty and blur                                            | "invalid entry" + the error text is read as the description                                                                                                       |

Anything that fails here is a defect against the Volt contract, whatever the axe result.

## Plan 15: how to run a session

Serve the pages once, from the repository root:

```bash
node scripts/check-quartz-consumer.mjs 21.2.0 --keep   # prints the kept folder
node scripts/serve-static.mjs <folder>/app/dist/primitives-mixed/browser 4401   # package + copy, ng-primitives
node scripts/serve-static.mjs <folder>/app/dist/quartz-mixed/browser 4402       # package + copy, Quartz
node scripts/serve-static.mjs <folder>/app/dist/primitives/browser 4403         # full demo, ng-primitives
node scripts/serve-static.mjs <folder>/app/dist/quartz/browser 4404             # full demo, Quartz
pnpm build:lib && pnpm exec vite --config e2e/consumer/vite.config.ts --port 5185 --host   # contract fixtures
```

A phone (TalkBack) or a Windows machine (NVDA) reaches them over the LAN with `--host` or a tunnel;
`serve-static.mjs` listens on this machine only.

Run in this order. "mixed" is ports 4401/4402 (sections "Package" and "Copy" = both distribution modes), "demo"
is 4403/4404, "fixtures" is `http://localhost:5185/contracts.html#<name>` (ng-primitives, package).

| Priority | Area                     | Rows       | Where                                                   |
| -------- | ------------------------ | ---------- | ------------------------------------------------------- |
| 1        | Form Field errors        | 12, 26     | mixed; demo "Form fields"                               |
| 2        | Select                   | 9, 14, 21  | demo "Form fields"; fixtures `#select`; `/create-theme` |
| 3        | Combobox                 | 25         | mixed; fixtures `#combobox`                             |
| 4        | Radio Group              | 4, 22      | mixed; fixtures `#radio`                                |
| 5        | Slider, Range Slider     | 23, 24     | mixed; fixtures `#sliders`                              |
| 6        | Input OTP                | 28         | demo (4403/4404); fixtures `#otp`                       |
| 7        | Dialog, nested overlays  | 10, 15, 27 | mixed; fixtures `#nested-overlays`                      |
| 8        | Toast                    | 11         | demo (4403/4404)                                        |
| 9        | Theme Studio diagnostics | 17         | `pnpm dev`, `/create-theme`                             |

Pairs: VoiceOver + Safari (macOS), NVDA + Firefox (Windows), TalkBack + Chrome (Android).

Add one record per row, backend, mode and pair, with every field below. A record without an assistive-technology
version and a tester is not a result. An accessibility-tree dump, an axe run or a script is not a session.

| Field           | What to write                                                               |
| --------------- | --------------------------------------------------------------------------- |
| Row / component | Row number and component                                                    |
| Date, tester    | Date of the session and who ran it                                          |
| Environment     | Operating system, browser and version, assistive technology and version     |
| Build           | Backend (ng-primitives or Quartz), distribution (package or copy), commit   |
| Route / fixture | Where the steps were run                                                    |
| Steps           | The row's steps, plus anything done differently                             |
| Expected        | The row's expected column                                                   |
| Actual          | What was spoken or happened, in the reader's words                          |
| Result          | PASS, FAIL or NOT APPLICABLE                                                |
| Limitations     | What was not covered (speech settings, mode, a step that could not be done) |

Setup and interaction steps and the expected speech are the row's own columns below.

### Row 28 — Input OTP

| #   | Component | Steps                                                                  | Expected announcement / behaviour                                                                                          |
| --- | --------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 28  | Input OTP | Tab to "Code"; type digits; Backspace; paste a full code; reset a form | One text field named "Code" (never one per cell); typed digits are read; autofill of a one-time code is offered on a phone |

Automated support (not a substitute): `describeInputOtpContract` on both backends,
`e2e/quartz-consumer/remaining.spec.ts` and, since Plan 20, `e2e/contracts/two-engine-otp-name.spec.ts`, which reads the
browser's accessibility tree (one text field per OTP; names from `aria-label`, `ariaLabel`, `aria-labelledby`, a
`<label for>` and the default) in Chromium, Firefox and WebKit. That is what the browser computes, not what a screen
reader speaks: row 28 stays NOT TESTED until a line with an assistive-technology version and a tester is added above.
Also check a `<label for>` that points at the OTP's `id` (fixed in Plan 20: the default name used to override it).

## Plan 21 additions (audit VOLT-AUD-012) — NOT TESTED

The December 2026 audit asked for a priority pack on a real phone and a desktop screen reader. No assistive-technology
session was available for Plan 21 either; these rows are the pack, not results. Run them before the Priority-1 rows above.

| #   | Component          | Steps                                                                                                                                                                                                      | Expected announcement / behaviour                                                                                                                                     |
| --- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 29  | Drawer with a form | Phone (TalkBack + Chrome, VoiceOver + iOS Safari) at 320–375 px: open the drawer form (fixtures `two-engine.html#<engine>/drawer-form`), swipe through every field, open the soft keyboard on the last one | Dialog role and title on open; every field reachable and read; the focused field scrolls into view above the keyboard; nothing read outside the drawer                |
| 30  | Input OTP name     | Desktop and phone: a field labelled "Code" through `<label for>`, then through `aria-labelledby`                                                                                                           | One field named "Code" in both cases, never "One-time password"; the hint is the description                                                                          |
| 31  | Toast queue        | Show three toasts, dismiss the first with its Close button, then dismiss all                                                                                                                               | Each toast announced once, politely (error: assertively); dismissing one never re-announces the others; focus returns to the page                                     |
| 32  | Recipes pause      | Home, Recipes section: Tab to "Pause the animation", Space; then Tab on                                                                                                                                    | Button named "Pause the animation" then "Resume the animation"; the stage is not announced; all movement stops while paused; with reduced motion the button is absent |
| 33  | Copy results       | Hero install command and any code panel: activate copy                                                                                                                                                     | "Copied" is announced once, politely, without moving focus                                                                                                            |
| 34  | Theme Studio HEX   | Type `12zz` in a token's hex field, Tab away, then fix it                                                                                                                                                  | On leaving: invalid, the format and the colour still in use are read as the description; fixing it clears the invalid state silently                                  |
| 35  | Skip link          | Any page: first Tab, Enter                                                                                                                                                                                 | "Skip to content" is first; focus lands in the main region, which is announced                                                                                        |
| 36  | Scrollable code    | Tab to a long code sample and to the exported CSS in Theme Studio; arrows, Page Down                                                                                                                       | Announced as a region with the sample's name; scrolls; Tab moves on (no trap)                                                                                         |

Automated support (not a substitute): `e2e/contracts/two-engine-drawer-reflow.spec.ts`, `two-engine-otp-name.spec.ts` and
`two-engine-toast.spec.ts` in Chromium, Firefox and WebKit.

## Plan 23 additions (virtualized lists and overlay options) — NOT TESTED

| #   | Component            | Steps                                                                                                 | Expected announcement / behaviour                                                                  |
| --- | -------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 37  | Virtualized Select   | Combobox docs, "Long lists": open the select, arrow past the first screen, End, Home, Enter; reopen   | Each option read with its position in the whole list ("12 of 1000"); reopening reads the choice    |
| 38  | Virtualized Combobox | Same page: type part of a name, arrow through the results, Enter; then swipe through the list (phone) | The result count and positions match the filtered list; swiping reaches rows that were not mounted |

## Plan 24 additions (modals, virtualized selection, forms) — NOT TESTED

Fixtures are those of `pnpm test:e2e:contracts`. The admin application (`e2e/quartz-consumer/admin.ts`) is built by
`node scripts/check-quartz-consumer.mjs 22 --keep`; serve either backend from the folder it prints with
`node scripts/serve-static.mjs <kept>/app/dist/admin-primitives/browser 5480` (or `admin-quartz`).

| #   | Component                | Steps                                                                                                                                                                       | Expected announcement / behaviour                                                                                                                                  |
| --- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 39  | Modal focus in Safari    | VoiceOver + Safari: open a Dialog and a Drawer, move with Option+Tab past the last control and Option+Shift+Tab before the first; also try swipes                           | Focus and the VoiceOver cursor stay in the modal and wrap; nothing behind it is read                                                                               |
| 40  | Virtualized options      | Admin app: edit a customer, open "Backup owner", type "0987", arrow through the results; then open "Account owner" twice, pressing End and Escape each time (both backends) | Each option read with its position in the filtered list ("2 of 11"); the result count is announced once; the second opening answers the keyboard as the first does |
| 41  | Browser autofill         | Real saved address or password profile: autofill the Input, OTP and form fixtures in Safari, Chrome and Firefox                                                             | The value reaches the form model; no error flashes; the filled state is read on focus                                                                              |
| 42  | Failed save and retry    | Admin app: edit a customer and save (the first save of a session fails), then "Retry"                                                                                       | The error is announced assertively once with its text; the pending state is announced; success is polite                                                           |
| 43  | Nested overlays          | Admin app: Drawer → Select, then a row menu → delete confirmation; Escape at each depth                                                                                     | One layer closes per Escape; focus returns to what opened that layer                                                                                               |
| 44  | Keyboard only, no reader | Run the whole admin workflow with the keyboard in Safari, Firefox and Chrome, at 320 px and 1280 px                                                                         | Every step is reachable; focus is always visible and never lost to the page body after a dialog, drawer, menu, select or toast closes                              |

## Plan 29 additions (replaced controls, long lists, pagination) — NOT TESTED

Serve `/two-engine.html#ng-primitives/hardening` and `/two-engine.html#quartz/hardening` with
`pnpm exec vite --config e2e/consumer/vite.config.ts --port 5185`. Run each row in both, with VoiceOver + Safari and NVDA + Firefox.

| #   | Component             | Steps                                                                                                           | Expected announcement / behaviour                                                                                                    |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 45  | Replaced form control | Read "Email" (disabled), press "Replace controls", go back to "Email", leave it empty with Tab, return and type | "Dimmed" / "unavailable" at first, then editable; "invalid entry" and "Email is required" once; neither after typing                 |
| 46  | Disabled ends         | In "Row", open the list, press Ctrl+Home, Ctrl+End, ArrowUp, Enter                                              | "Row 4000, 4001 of 10000", "Row 5999, 6000 of 10000", "Row 5998"; the input then reads "Row 5998"; no silence while the list scrolls |
| 47  | Pagination end        | Focus "Next page", press Enter to reach the last page                                                           | The new page button is read as the current page; focus is not lost to the page body                                                  |

## Plan 13 additions (Form Field with Checkbox, Switch and Select) — NOT TESTED

Both backends, in the consumer fixture's "Form fields" region.

| #   | Component         | Steps                                                                                 | Expected announcement / behaviour                                                                                                                     |
| --- | ----------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 19  | Checkbox in field | Tab to "FF check", Space twice, Tab away; return; click its label                     | Name "FF check", required, hint and outside note read as description; after leaving unchecked, "invalid" and the error once; label click toggles once |
| 20  | Switch in field   | Tab to "FF switch", Space twice, Tab away; return; click its label                    | Name "FF switch", on/off per press; hint, note and error read as description; label click toggles once                                                |
| 21  | Select in field   | Click the "FF select" label; Enter, Escape; Tab away; return and choose "FF option y" | Label click announces a collapsed combobox "FF select" without opening; no error while choosing; error read after leaving, gone after a choice        |

## Plan 14 additions (Form Field with Radio Group, Slider, Range Slider, Combobox) — NOT TESTED

Both backends, with VoiceOver, NVDA and (where available) TalkBack. Build the fixture with
`pnpm check:quartz-consumer 22 --keep` and serve `app/dist/primitives-mixed` and `app/dist/quartz-mixed`
(`node scripts/serve-static.mjs <dir>/browser <port>`); its "Package" region has each control in a field. Automated
support: `packages/volt/testing/form-field-composite-contract.ts` and `e2e/quartz-consumer/mixed.spec.ts`.

| #   | Component            | Steps                                                                    | Expected announcement / behaviour                                                                                 |
| --- | -------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 22  | Radio group in field | Click the "size" label; arrows; Tab away                                 | Group "Package size" announced, focus on a radio without selecting it; arrows select; position "1 of 2"           |
| 23  | Slider in field      | Click the "volume" label; arrows, Home, End                              | "Package volume, slider, 0"; the label click does not change the value; each step announces the value             |
| 24  | Range slider         | Click the "price" label; Tab to the other thumb; arrows                  | "Package price Minimum" / "Maximum" are distinct; each thumb reads the description; thumbs never cross            |
| 25  | Combobox in field    | Click the "fruit" label; type; arrows; Enter; Escape; Tab away           | Label click announces a collapsed combobox without opening; result count announced once; focus stays on the input |
| 26  | Field errors         | With a failing validator, leave each of 22–25                            | "invalid" and the error text read as the description, once; gone after a valid choice                             |
| 27  | Dialog focus         | Open the "Package" dialog from the keyboard, Escape, then the "Copy" one | Title and description read; focus returns to the button that opened each                                          |

## Plan 08 additions (Theme Studio and composition)

| #   | Scenario                   | Steps                                                                                                               | Expected announcement / behaviour                                                                                                  |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 13  | Keyboard-only form         | voltui.dev/create-theme → Preview → Settings form: Tab through, leave the email empty, submit, accept terms, submit | Every field reachable; errors read as descriptions after submit; "Settings saved" announced politely once                          |
| 14  | Select inside Dialog       | Preview → Data and overlays → row menu → Edit → Status select: open, arrows, Escape, Escape                         | First Escape closes only the listbox; second closes the dialog; focus returns to the row's actions button                          |
| 15  | Nested overlay dismissal   | Same as 14, plus clicking the overlay with the listbox open                                                         | Only the innermost layer closes per Escape                                                                                         |
| 16  | Theme Studio token editing | Colour tokens: Tab to a picker, then its hex field; type a value; Undo                                              | Picker named by the token, described by its role; hex field "Primary hex value"; "edited" read after a change; Undo restores       |
| 17  | Contrast diagnostics       | Make a pair fail; read the result; Edit token; apply the suggestion                                                 | Result read as words ("Fail", ratio, threshold, role), not colour; Edit token moves focus to the field; applying is announced once |
| 18  | Saved-theme dialogs        | Save, rename, delete (alertdialog), open a saved theme with unsaved changes                                         | Dialog role and title on open; Cancel focused first in destructive dialogs; focus returns; save/delete notices announced once      |

### Automated evidence for these rows (not a substitute)

Recorded in `specs/archive/v2/08-theme-authoring.md`: the keyboard paths of 14–17 were driven with real
keyboard events in Chromium, Firefox and WebKit (Playwright: `e2e/theme-studio.spec.ts`,
`e2e/contracts/theme-custom.spec.ts`, `e2e/contracts/adaptive.spec.ts`, plus a scripted pass over the
studio). That proves focus order, Escape layering, focus return and live-region text in the DOM, not what
a screen reader speaks. Manual browser zoom (as opposed to the emulated CSS zoom and the 320 px reflow
the contracts measure) was not performed either.
