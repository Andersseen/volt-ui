# Plan 28 — Native overlay adoption & interaction parity (1.9.0)

**Status:** implemented on `feat/volt-1.9-native-overlay-adoption`; hosted CI and publication pending.
**Base:** `main` @ `e03d86a2` (PR #333). **Targets:** `@voltui/components` 1.9.0, `@voltui/cli` 1.9.0,
`@voltui/agent` 0.7.2 (its bundled skills changed in PR #333 and here).

## Entry state

- Quartz `0.20.0` published on npm (`@quartz-headless/core`, `@quartz-headless/primitives`). It was not published when
  the work was first attempted (its release preflight had failed); nothing was built against an unpublished tarball.
- ng-primitives stays the default backend. Quartz stays stage 1, experimental.

## Delivered

- [x] Quartz `^0.20.0`: dev and optional peer dependencies, lockfile, generated backend metadata, READMEs.
- [x] `[voltPopover]`: `showDelay`, `hideDelay` (Quartz scheduling; no Volt timer).
- [x] `[voltDropdownMenu]`: `showDelay`, `hideDelay`, `triggers`. Same type as the default entry; `enter` / `arrowkey`
      are accepted and inert.
- [x] Five omitted-input exceptions removed from `contract-exceptions.json` and `migration-inventory.json`.
- [x] Toast: a persistent toast was un-persisted after one focus cycle; fixed in PR #333 with regression tests. Hover
      and focus holds do not release each other.
- [x] Differential contract (`packages/volt/testing/scheduling-contract.ts`) and browser contract
      (`e2e/contracts/two-engine-scheduling.spec.ts`: pointer travel, focus, touch, sibling popovers, destroy while
      pending, menus inside Dialog and Drawer).
- [x] Recipes and demos audited: none configures a delay or a trigger mode, so no example was disabled for Quartz and
      none needed enabling.

## Remaining differences and limitations

See "Delays and triggers" in `docs/headless-backends.md`. Cooldown, template context, virtual anchors and
`trackPosition` stay omitted: Quartz 0.20 has none of them. Adapters kept: menu keyboard-to-click forwarding,
connected-host `closed` forwarding, Combobox committed value, tooltip width.

**Upstream defect, not worked around:** with Quartz, Escape on a hover-opened menu inside a modal Dialog, focus on
another control of the dialog, closes both. Full parity is not declared for that scenario.

- Reproduction: `/two-engine.html#quartz/scheduling` → "Open dialog" → focus "Note" → hover "Dialog actions" → Escape.
- Affected: `@quartz-headless/primitives` 0.20.0; seen in Chromium. ng-primitives closes the menu only.
- Intended behaviour: one Escape closes the topmost layer (the menu); the dialog stays.
- [x] Reported to Quartz: https://github.com/Andersseen/quartz/issues/92

## Accessibility

Automated only: DOM and accessibility-tree assertions in jsdom and Playwright. No VoiceOver or NVDA pass and no manual
verification was performed. Quartz is not promoted.

## Measurements

No bundle-size or lifecycle measurement was taken, and no improvement is claimed.

## Verification

Recorded in the pull request: local results, what could not run locally and why, and the hosted run.

## Open questions

None.
