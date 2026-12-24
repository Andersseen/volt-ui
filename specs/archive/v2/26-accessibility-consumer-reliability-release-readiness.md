# Plan 26 — Accessibility, consumer reliability and release readiness

**Entry:** `f8139bb8` (`main`, PR #330 merged). **Branch:** `feat/volt-1.7-accessibility-consumer-readiness`.
**Target:** `@voltui/components` and `@voltui/cli` **1.7.0** (npm `latest` was 1.6.0 on 2026-12-18); `@voltui/agent` stays
0.7.1 (no published file changed). **Status:** partially implemented, see "Done" and "Not done" — nothing below is
claimed that was not run.

## Upstream state (revalidated 2026-12-18)

| Fact                                               | Value                                                                                       |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| npm `latest`, `@quartz-headless/core`/`primitives` | 0.19.0; lockfile integrity equals the registry's (`sha512-jpV8ohkK…`)                       |
| Source commit of the published 0.19.0              | `c5783dde8259fb511d3b7e610262772e8cd2eaf1` (SLSA provenance, `deploy.yml` on Quartz `main`) |
| Plan 25 development candidate                      | `940c0d5`, tarballs self-identifying as 0.18.0: **history**, not the published artifact     |

## Done

- **Plan 25 reconciled.** Obsolete "0.17.0 is latest / 0.19.0 unpublished" statements corrected in Plan 25 and
  `docs/headless-backends.md`; the candidate build is described as history.
- **Candidate verification audited.** `scripts/check-quartz-consumer.mjs --quartz-candidate` overrides peer ranges, yet
  its evidence file said `strictPeerResolution: PASS`. It now says `NOT PROVEN` for a candidate; only an install of a
  published version reports PASS. Run without the option against the published 0.19.0 (Angular 22): see Evidence.
- **Tooltip accessibility, both engines** (`e2e/contracts/two-engine-tooltip-a11y.spec.ts`, fixture
  `e2e/consumer/src/two-engine/tooltip-a11y.ts`): focus opens it and the trigger is described by it; the pointer can move
  onto the content; Escape dismisses it and focus stays; it reopens; destroying the trigger leaves nothing behind.
  **Defect found and fixed (default entry):** ng-primitives' `hoverableContent` defaults to off, so the content closed as
  the pointer moved onto it (WCAG 1.4.13). `VoltTooltip` now provides `hoverableContent: true`; no input was added, so the
  two entries' API is unchanged. Quartz already passed.
- **Release prepared:** `pnpm release:bump minor` for components and CLI (1.7.0), changelog released, generated metadata
  refreshed.

## Upstream findings for the next Quartz development

1. **Tooltip: focus and pointer are independent in Quartz, not in ng-primitives.** ng-primitives closes on blur whatever
   the pointer does. Quartz keeps it open while hovered. Volt does not paper over either (the one test is skipped for
   ng-primitives with the reason in the spec).
2. **Still missing upstream** (unchanged, listed in `contract-exceptions.json`): open/close delays, trigger modes,
   reopen cooldown, template `context`, tooltip `position`/`trackPosition`/overflow detection.
3. Items 4–7 of "Upstream limitations found by the parity harness" in `docs/headless-backends.md` are unchanged.

## Not done (explicit, not hidden)

The request covered far more than one session could verify. These were **not** performed and no result is claimed:

- **F (rest):** Combobox, Toast and Splitter differential accessibility tests. Volt has no Quartz Splitter adapter
  (`resizable` is engine-free).
- **G:** a full classification of every remaining Quartz adapter (only the tooltip `w-max`, Menu key forwarding, the
  `closed` lifecycle and committed Combobox semantics are recorded as intentional, from Plan 25).
- **H:** native VoiceOver/NVDA automation. Not investigated; manual accessibility rows remain NOT TESTED.
- **Compositions and application workflows** (dialogs with Combobox/Select, nested menus, route changes with open
  overlays, admin starter on both engines) beyond what the existing suites cover.
- **Angular 21.2, mixed-backend and CLI-copy matrices**, bundle-size and lifecycle measurements against `main`.
- **Stage 2 promotion:** Quartz stays at stage 1, experimental.

## Evidence (authoring host: Linux aarch64, Node 24, shared machine at load average ~30 on 6 cores)

| Check                                                           | Result                                                                                                                                                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm vitest --run packages/volt/src/lib/quartz …/tooltip`      | 30 files, 934 passed, 4 skipped                                                                                                                                                             |
| `two-engine-tooltip-a11y` Chromium + Firefox                    | 18 passed, 2 skipped (ng-primitives blur case)                                                                                                                                              |
| same, WebKit                                                    | **not run**: the WebKit build is not installed on this host                                                                                                                                 |
| `check-quartz-consumer.mjs 22` (published 0.19.0, strict peers) | install and builds passed; Chromium run **214 passed, 10 failed with timeouts** (hung pages), under an unrelated heavy workload on the host. Not re-run to green locally; hosted CI decides |
| full `pnpm test:run`                                            | first run aborted under the same load (timeouts in app-level specs); library specs pass alone                                                                                               |
