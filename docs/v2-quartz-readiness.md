# Volt UI v2 — Quartz default backend readiness

**Verdict: NOT READY** (2026-12-23, Volt 1.10.0, Quartz 0.20.0). ng-primitives stays the default. Three things block it:
an open defect in Quartz, no stability statement for a 0.x engine, and no screen-reader session on either backend. A green
test suite does not change any of the three.

## A. Architecture

| Item                         | State                                                                                                    | Verdict             |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------- |
| One contract, two engines    | Contracts written once in `packages/volt/testing`, run on both                                           | READY               |
| Entry points                 | `/quartz` and default; engine-free families in one shared entry                                          | READY               |
| Engine isolation             | `pnpm check:bundles`: neither one-engine application ships the other engine                              | READY               |
| Bridge into Quartz           | Typed and asserted in development, but replaces fields that Quartz does not promise are replaceable      | CONDITIONALLY READY |
| Swapping what the default is | Not built. v2 needs an `/ng-primitives` entry before the default can move, so nobody is forced to follow | NOT READY           |

## B. Behaviour and API

22 of 45 families are verified equivalent, 14 differ on purpose, 8 are limited by Quartz and 1 has a confirmed defect
([parity matrix](headless-backends.md#parity-matrix), generated).

| Item                | State                                                                                    | Verdict             |
| ------------------- | ---------------------------------------------------------------------------------------- | ------------------- |
| Family coverage     | 45 of 45                                                                                 | READY               |
| Forms               | Same `ControlValueAccessor` contract, including a control replaced under a mounted field | READY               |
| Long lists          | Same bounded window; tested to 10,000 rows                                               | READY               |
| Inputs Quartz lacks | 13, each with an alternative; adopt or drop before v2 (requirement 7)                    | CONDITIONALLY READY |
| Layered dismissal   | [quartz#92](https://github.com/Andersseen/quartz/issues/92) open                         | NOT READY           |

## C. Accessibility

| Item                                  | State                                                                                                        | Verdict   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------- |
| Roles, names, states, keyboard, focus | Automated on both engines, in jsdom and real browsers. This is not a conformance claim                       | READY     |
| VoiceOver, NVDA, TalkBack             | **Pending.** No session has been run; every row of the [checklist](quality/manual-a11y-checklist.md) is open | NOT READY |

## D. Distribution and compatibility

| Volt   | Angular | CDK   | ng-primitives | Quartz core and primitives | Package | Copy | SSR and hydration |
| ------ | ------- | ----- | ------------- | -------------------------- | ------- | ---- | ----------------- |
| 1.10.x | 21.2+   | 21.2+ | 0.132.x       | ^0.20.0 (optional)         | both    | both | both              |
| 1.10.x | 22      | 22    | 0.132.x       | ^0.20.0 (optional)         | both    | both | both              |

"Both" means both backends, on what `check:angular-compat`, `check:quartz-consumer` and `check:install-commands` build from
packed tarballs. Installing on Angular 21 needs the CDK major in the command (`@angular/cdk@21`); the documented commands have it.

| Item                    | State                                                               | Verdict             |
| ----------------------- | ------------------------------------------------------------------- | ------------------- |
| Installation            | Documented commands resolve with npm and pnpm without `--force`     | READY               |
| Engine release policy   | Quartz 0.x, no stability statement (requirement 3)                  | NOT READY           |
| Migration for consumers | The changes are listed per family and compiled; there is no codemod | CONDITIONALLY READY |

## E. Performance

Minified applications built as the Angular CLI builds them, gzip, over the same application with no component
(`pnpm check:bundles`, 2026-12-23):

| Application         | ng-primitives | Quartz  |
| ------------------- | ------------- | ------- |
| Button              | 25.6 kB       | 23.1 kB |
| Input and Checkbox  | 44.1 kB       | 37.5 kB |
| Dialog              | 79.3 kB       | 59.2 kB |
| Select and Combobox | 79.2 kB       | 58.2 kB |
| Ten families        | 119.1 kB      | 95.3 kB |

The ten families split between both engines weigh 129.2 kB, so mixing engines gives the gain up. Verdict: READY. Size is
a reason to finish this work, not a reason to skip the blockers.

## What has to happen, in order

1. Quartz closes quartz#92 and answers requirements 2 to 4 of [quartz-upstream-requirements.md](quartz-upstream-requirements.md).
2. Someone runs the manual checklist with VoiceOver and NVDA on both backends and records it.
3. Volt decides on the 13 missing inputs: wait for them or deprecate them in 1.x.
4. Volt ships `@voltui/components/ng-primitives` in a 1.x minor, so an application can pin its engine before the default moves.
5. Quartz holds stage 2, then stage 3, of the [promotion stages](headless-backends.md#promotion-stages) for the releases they ask for.
6. Only then: the major that changes the default, with a codemod and ng-primitives still published.
