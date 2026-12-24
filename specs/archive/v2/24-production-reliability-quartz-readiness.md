# Plan 24 — Production reliability, accessibility and Quartz readiness

**Entry:** `40640795` (`main`). **Branch:** `feat/production-reliability-quartz-readiness`. **Target:** Volt UI 1.7.0.
**Status:** implemented; not merged, not published, not deployed, no tag. Manual accessibility checks pending.

No new dependency, component family or selector. No public export removed. ng-primitives stays the default and Quartz
optional and experimental. No upstream package modified.

## Versions and semver (recommendation; nothing bumped here)

| Package              | From  | Suggested | Why                                                                                |
| -------------------- | ----- | --------- | ---------------------------------------------------------------------------------- |
| `@voltui/components` | 1.6.0 | 1.7.0     | fixes, plus one timing change to note: `VoltDialogRef.closed` now follows the exit |
| `@voltui/cli`        | 1.6.0 | 1.7.0     | copies the new shared file; composition registry carries the updated settings form |
| `@voltui/agent`      | 0.7.1 | unchanged | nothing it ships changed                                                           |

## Workstreams

- [x] **A. Release reliability.** Obsolete published exceptions removed; an expired entry warns on `main` and fails
      pull requests and the weekly run; availability regenerated. `check:published` passed on Angular 22 and 21.2.0.
- [x] **B. Interaction defects.** Modal focus in Safari, Select first open, Navigation Menu reopening.
- [x] **C. Accessibility.** Virtualized option position; dialog close timing; trigger focus; target size reviewed, not
      changed; manual checklist reconciled. **Manual checks not performed.**
- [x] **D. Quartz.** Seven findings revalidated and an eighth added; 18 omitted inputs inventoried; readiness matrix,
      promotion stages and recommendation (stay experimental) in `docs/headless-backends.md`.
- [x] **E. Integrated application** across both engines and both distributions.
- [x] **F. Recipes.** The settings form picks a time zone from a virtualized Select.
- [x] **G. Lifecycle and performance.** Measured; no leak found.
- [x] **H. Test audit.** Expected failures reported apart; one remains (`e2e/consumer.spec.ts`, WebKit on macOS, the
      upstream focus trap); WebKit parity differences traced to the harness.

Evidence for every item: [`evidence/plan-24/README.md`](../../v2/evidence/plan-24/README.md).

## Decisions

- Dialog `closed` on the default entry follows Quartz's later timing instead of the reverse: an earlier signal let
  focus restoration override what the consumer focused.
- The `(closed)` output of the `[voltDialog]` / `[voltDrawer]` triggers keeps ng-primitives' documented timing.
- No adapter for the 18 inputs Quartz does not carry: each needs an upstream capability or is better deprecated.
- No global enlargement of checkbox or range thumbs: no failing evidence.
- No `v2` codemod and no backend promotion.

## Not done

- Manual assistive-technology, real Safari and mobile device checks.
- Lifecycle measurement in Firefox and WebKit, and direct counting of timers and observers.
- Upstream reports for the eight Quartz findings and the ng-primitives focus trap.
