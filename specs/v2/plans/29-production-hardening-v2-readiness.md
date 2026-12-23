# Plan 29 — Production hardening, backend contract consolidation and v2 readiness (1.10.0)

**Status:** implemented on `feat/volt-1.10-production-hardening`; hosted CI, review and publication pending.
**Base:** `main` @ `92229ca6` (1.9.0). **Targets:** `@voltui/components` 1.10.0, `@voltui/cli` 1.10.0, `@voltui/agent` patch.
**Source:** independent audit of the published 1.8.0 (`e03d86a2`), findings V01 to V10.

## Scope

ng-primitives stays the default and Quartz stays experimental, stage 1. Quartz is not changed from here. No new component
family, no redesign.

## Findings

| Finding                               | Result                                                             | Proof                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| V01 replaced `FormControl`            | Every form family follows the new control on both engines          | dynamic control contract; `e2e/contracts/two-engine-hardening.spec.ts`                      |
| V02 install commands                  | Commands carry the CDK major                                       | `pnpm check:install-commands`                                                               |
| V03 Quartz compatibility guidance     | Angular sentences are generated from peer ranges                   | `generate-backend-support`, `scripts/published-claims.spec.mjs`                             |
| V04 virtualization with disabled rows | Bounded window, both engines                                       | `virtual-selection-contract.ts`; the browser contract, 10,000 rows                          |
| V05 Pagination and numeric inputs     | Nearest page shown, model untouched, focus kept                    | `pagination-state.ts`, `pnpm check:backend-migration`; the browser contract                 |
| V06 two answers about Quartz's status | One authored status, `quartz/backend-status.json`                  | generated into the site, the READMEs and the MCP                                            |
| V07 NG0912 collisions                 | 55 to 21. Ten families compile once in `@voltui/components/shared` | `pnpm check:package-entries` pins the 21, which only choose a style renderer in development |
| V08 published examples                | All compile as published                                           | `pnpm check:examples`                                                                       |
| V09 bridge into Quartz                | Typed, asserted in development, one allowed direct write           | `quartz-bridge.spec.ts`; `docs/quartz-upstream-requirements.md`                             |
| V10 Swap Story and catalog browser    | Both fixed; the search kept losing characters for real users       | Recipes specs                                                                               |

## Acceptance criteria

- [x] Each finding is reproduced by a failing test before its fix, or classified with evidence.
- [x] Browser contract on both engines (Chromium and Firefox locally, WebKit in CI).
- [x] One parity verdict per family, generated (`docs/headless-backends.md`, "Parity matrix").
- [x] Bundle weight per scenario and engine isolation in CI (`pnpm check:bundles`).
- [x] Component counts explained and tested: 44 components, 45 families, 43 gallery cards.
- [x] Quartz requirements with acceptance tests; v2 verdict with its blockers.
- [ ] Hosted CI green on the pull request.
- [ ] VoiceOver and NVDA session on both backends (checklist rows 1 to 47). Needs a person with those systems.
- [ ] quartz#92 fixed upstream.

## Found on the way

- jsdom could not show that Chromium blurs a button while it is being disabled. The first focus fix for Pagination passed
  its unit test and failed in the browser on the default engine.
- Slow navigation overwrote newer search text in Recipes.
- `volt add --install` left out the Angular packages a copied component imports.

## Open questions

- The Glossa messages `gallery.cli.quartz` and `landing.backends.quartzAngularGap` are no longer used and state something
  outdated. Removing them needs a valid `GLOSSA_TOKEN`; the server answered 401 during this work.
