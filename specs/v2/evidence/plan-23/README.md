# Plan 23 evidence

Recorded 2026-12-12 on macOS (Darwin 27), branch `feat/quartz-native-integration-architecture`, entry `b6e6191f`.

## Upstream

| Package                       | Version | Integrity (npm)                                                                                   |
| ----------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `@quartz-headless/core`       | 0.17.0  | `sha512-bAZv4YnXuabbJmmZRdI66qVenBRSbROA2m38kZDFNY0LUuzlMUmHHTwDwXVzmDQN/jMaIALt7tfKHm2xJn/VPQ==` |
| `@quartz-headless/primitives` | 0.17.0  | `sha512-Yht3qAMN1mirO6HgKh0wwIj2S794/VPnLyFrNzbr/GqbYtPFVRiK3b09rQb4JipKjaJUUiKg+2giQcQGgyyrHw==` |

Both declare `^21.2.0 || ^22.0.0` for Angular.

## Virtualized lists

Built docs site, Chromium, `/docs/components/combobox` "Long lists" demo, Select. Median of 7 fresh pages.

| Backend       | Items  | Options mounted | Click to highlighted option | End to last row |
| ------------- | ------ | --------------- | --------------------------- | --------------- |
| ng-primitives | 1,000  | 13              | 68 ms (first option)        | 16 ms           |
| ng-primitives | 10,000 | 13              | 64 ms (first option)        | 16 ms           |
| Quartz        | 1,000  | 13              | 67 ms                       | 16 ms           |
| Quartz        | 10,000 | 13              | 66 ms                       | 16 ms           |

One machine, not a budget. With Quartz, focus moves into the popup just after the options render; a key sent by a script
in that gap goes to the trigger.

## Bundles (packed consumer, Angular 21.2.0), `main` against this branch

| Build          | `main` gzip | Branch gzip | Change |
| -------------- | ----------- | ----------- | ------ |
| minimal        | 56,109      | 56,104      | 0.0%   |
| composition    | 143,664     | 143,931     | +0.2%  |
| components tgz | 466,666     | 494,013     | +5.9%  |
| CLI tgz        | 432,335     | 439,580     | +1.7%  |

## Local results

| Check                                                                    | Result                              |
| ------------------------------------------------------------------------ | ----------------------------------- |
| unit (`test:coverage`)                                                   | 3,287 passed, 4 skipped             |
| static checks, `build`, `build:recipes`, `build:storybook`, three packs  | pass                                |
| `test:e2e:contracts` (Chromium, Firefox, WebKit)                         | 1,200 passed, 12 skipped            |
| `test:storybook`                                                         | 31 passed                           |
| `test:e2e:ci` / `test:e2e:recipes:ci`                                    | 282 (134 skipped) / 306 passed      |
| consumer, consumer-cli, Angular 22 compat, Quartz consumer 21.2.0 and 22 | pass                                |
| `check:published`                                                        | pass; one example listed unreleased |
| `test:e2e:parity`                                                        | 133 passed, 2 failed (below)        |

**Visual parity:** WebKit `sidebar` and `tabs` fail on this machine, on this branch and on a clean `main` worktree alike
(theme presets differ between the two captures). Not changed here; hosted CI decides.

**`format:check`:** reports files this branch does not touch, as `main` does.

Manual screen-reader and Autofill checks were not run (rows 37–38 of `docs/quality/manual-a11y-checklist.md`).
