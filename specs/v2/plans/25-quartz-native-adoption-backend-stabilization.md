# Plan 25 — Quartz native adoption and backend stabilization

**Entry:** `6d25f8d4` (`main`). **Branch:** `feat/quartz-native-adoption-backend-stabilization`. **Target:** Volt UI 1.8.0.
**Status:** merged to `main` (PR #330) against the **published** Quartz 0.19.0. Workstreams F–I were not done here and
moved to [Plan 26](26-accessibility-consumer-reliability-release-readiness.md). Manual accessibility checks not performed.
The sections below record the state **at authoring time (2026-12-17)**; where they say 0.19.0 was unpublished, it no
longer is (published 2026-12-17, source commit `c5783dde8259fb511d3b7e610262772e8cd2eaf1` per its SLSA provenance).

## Upstream state (revalidated 2026-12-17)

| Fact                                                     | Value                                                                 |
| -------------------------------------------------------- | --------------------------------------------------------------------- |
| npm `latest` of `@quartz-headless/core` and `primitives` | `0.17.0` (0.18.0 and 0.19.0 are not published)                        |
| Quartz 0.39 (intended 0.19.0)                            | PR #85 merged to Quartz `main` as `c9cb9d1`; feature head `940c0d5`   |
| Hosted candidate artifacts for 0.39                      | none: no successful `workflow_dispatch` of `deploy.yml` exists for it |
| `@voltui/components` / `@voltui/cli` on npm              | 1.6.0 (Plan 24, 1.7.0, is on `main`, not published)                   |

## Candidate used for development (not an npm release)

Built locally from Quartz `940c0d553040377c5eba136aa83c7a039a0c7a67` (`pnpm install --frozen-lockfile`, `pnpm build:lib`,
`pnpm release:pack`) in a throwaway clone; Quartz itself was not modified. The tarballs **self-identify as 0.18.0**.
They are neither the published 0.18.0 nor 0.19.0.

| Package                                 | sha256                                                             | integrity                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `quartz-headless-core-0.18.0.tgz`       | `62d613f252a7f77c2635d601a305fb4a445f35220b847ceb248ad52519400a9a` | `sha512-1jq+wSupI0ZnuGvaqrq0Qf36iRKYCnvSmBWK3mOjfJHBHM8ZI6HGZtUItO6OEPZWdQE7S+OLpAMDnSqCDM0Rpw==` |
| `quartz-headless-primitives-0.18.0.tgz` | `2c345df4f463bb3ccc5e504534c13669002c87b2e87e41da71324003c9496016` | `sha512-1jaHd5BnJE673qak1qzE9LJcf2xB7kH95oi/FoL3+jeJ9UgJRhY3JliFrJThZ8kOybSVQT6FVj6aeSyC7ud+7Q==` |

The rebuild after a reboot reproduced the same hashes. Repository manifests and the lockfile still say `0.17.0`: no
unavailable version, local path or override is committed. For the unit and contract suites the tarballs were extracted
over `node_modules/@quartz-headless/*` (untracked). For the packed-tarball consumer check:

```bash
node scripts/check-quartz-consumer.mjs 22 --quartz-candidate=<quartz>/release-artifacts
```

The option verifies both hashes against the manifest, installs from the temporary project and overrides the peer range
there only; the commit and integrity go to `install.json`. Do not run `pnpm generate:backend-support` or `pnpm manifest`
with the candidate installed: they read the self-reported 0.18.0 into `README.md` and the generated support file.

## Workstreams

- [x] **A. Combobox anchor.** `qzComboboxAnchor` on the field wrapper, `matchAnchorWidth`; the measuring, the shift and
      the open-time width are gone. New `e2e/contracts/two-engine-combobox-anchor.spec.ts` (edges, RTL, resized field,
      toggle) on both engines; without the directive 3 of its tests fail on Quartz.
- [x] **B. Combobox query.** The text/caret restore effect and its two fields are gone (about 25 lines, one `effect`).
      Kept: Volt's own value while the text diverges, `queryChange` from the input event, the live region.
- [x] **C. Menu hierarchy.** `submenu-close.ts` deleted, with the item's click handler and the trigger's `effect`,
      `DOCUMENT` and `MenuService` injection. Kept: Enter/Space turned into a `click`, `closed` only while connected.
- [x] **D. Select.** The `opened` re-registration in `VoltSelectContent` is gone.
- [x] **E. Tooltip.** **`w-max` kept.** Measured: without it the short label wraps on the candidate
      (`two-engine-anchor.spec.ts` fails), and it is the default entry's design too. Not claimed: the first-frame
      positioning, which upstream classifies and did not change.
- [ ] **F. Quartz 0.18 accessibility changes** (tooltip hover/scroll, combobox trigger name, actionable toast duration,
      splitter). Not reviewed; no differential tests added.
- [ ] **G. Adapter classification** beyond the four removals above. Not done. Inventory of omitted inputs unchanged
      (they are upstream backlog: delays, trigger modes, cooldown, `context`, tooltip `position`).
- [ ] **H. Screen-reader automation.** Not investigated. Manual rows remain NOT TESTED; no accessibility evidence was
      fabricated.
- [ ] **I. Integrated application and size/lifecycle measurements** for this change. Not repeated.

## Evidence (authoring host: Linux aarch64, Node 24)

| Check                                                                                                       | Result                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm vitest --run packages/volt/src/lib/quartz packages/volt/src/lib/components/combobox` on the candidate | 945 passed, 4 skipped                                                                                                                            |
| `e2e/contracts` Chromium + Firefox, built package, candidate                                                | 891 passed, 7 skipped                                                                                                                            |
| `pnpm lint`                                                                                                 | 0 errors, the same 13 warnings as `main`                                                                                                         |
| `pnpm typecheck:all`, `check:backend-migration`, `check:ai-docs`, `check:dogfood`                           | pass (on the candidate's types)                                                                                                                  |
| Full `pnpm test:run`                                                                                        | 3 timeouts under load (button link, token CSS compile, dashboard) that pass alone                                                                |
| `check-quartz-consumer` Angular 22, candidate, Chromium                                                     | pass: 224 passed, 2 skipped; strict AOT, SSR, hydration, isolation                                                                               |
| `check-quartz-consumer` Angular 21.2.0, candidate, Chromium                                                 | 221 passed, 3 timed out under load (two on the ng-primitives copy, one in `mixed`); the same 3 specs pass alone (6 passed); no assertion changed |

## Not reproduced here

WebKit (Playwright does not start it on this host), Firefox for the packed consumer, real-browser Safari, native
VoiceOver/NVDA, hosted CI against npm packages, `pnpm check:published` (needs the release).

## Versions (recommendation; nothing bumped)

`@voltui/components` 1.8.0 and `@voltui/cli` 1.8.0 after 1.7.0; `@voltui/agent` unchanged. The Quartz peer range must
become `^0.19.0` (dev dependency and lockfile likewise) in the same change that installs the published 0.19.0; until
then **CI against 0.17.0 fails by design**, because the removed workarounds are what made 0.17.0 work.

## Promotion assessment

Stays **stage 1, experimental**. Missing for stage 2: the manual assistive-technology pass; a published Quartz release
carrying these fixes proven by `check:published`; consecutive green runs on `main` over Angular 21.2 and 22 with it;
an owner decision on supported Quartz minors. Remaining workarounds: findings 4 (`w-max`, kept), 5 and 6 (intentional
upstream contracts), plus the typed-text value commitment.

## Next for Quartz (priority order)

1. `showDelay`/`hideDelay` and trigger modes with an accessible hover-menu design. 2. `cooldown`, `context`, tooltip
   `position`. 3. `trackPosition`. 4. A hosted `workflow_dispatch` candidate run for the release, so Volt can use verified
   artifacts.
