# Plan 16 — Product quality and intelligent adoption

**Status:** implemented on `feat/product-quality-intelligent-adoption`; manual AT pending; not merged, published or deployed.
**Entry:** `a231fa4aba75723913ed5d2018754ca49651487b` (merge of #283), local `main` equal to `origin/main`; its CI and
Release runs were green.

## Scope

A MCP discovery · B backend- and version-aware guidance · C trustworthy docs · D onboarding, upgrades and the two
inherited browser failures · E agent skills · F Recipes · G browser verification. Exclusions: those of the request (no
engines, families, redesigns, services, version bumps, publication or deployment). No new runtime dependency.

## A · MCP discovery

Deterministic ranking (`mcp/ranking.ts`, vocabulary in `mcp/intent-vocabulary.ts`): exact name, curated cues,
rarity-weighted words, `notFor` penalty; answers carry `confidence`, `matched`, `caution`; capabilities Volt lacks
return nothing with a hint. Benchmark and floors: `apps/web/src/server/tests/mcp-benchmark/`.

| Set (components)                      | Old top-1 / recall@3 / false positives | New                   |
| ------------------------------------- | -------------------------------------- | --------------------- |
| Development, 56 + 7 unsupported       | 62.5 / 85.7 % · 5 of 7                 | 100 / 100 % · 0       |
| Holdout, 20 + 5                       | 65.0 / 80.0 % · 5 of 5                 | 100 / 100 % · 1       |
| Compositions, 22 + 2                  | 81.8 / 86.4 % · 1 of 2                 | 100 / 100 % · 0       |
| **Blind second round, 18 + 4 unseen** | **5.6 / 22.2 % · 2 of 4**              | **22.2 / 22.2 % · 0** |

**Read the last row first.** The 100 % figures are contaminated: the same author wrote the holdout, the vocabulary and
the ranker. On phrasings written after the vocabulary was frozen, the right component is usually not found. The gain is
real for the phrasings the vocabulary covers and for refusing unsupported requests; it is not general language
understanding. The blind set is reported, never asserted, and must not be tuned against. "Searchable select in a form"
now returns Combobox first (before: Select, Form Field, Alert).

## B · Context-aware guidance

`get_component`, `get_usage_example` and `generate_cli_command` accept `backend`; Quartz answers use the Quartz entry or
`--base=quartz`, state experimental status, peers and differences, and withhold examples that use a missing API.
Version-aware answers say when an upgrade is needed and that equal version numbers do not mean equal contents.
Capabilities added for what source has and npm 1.4.x does not: `components.form-field-composite`,
`components.input-otp-naming`, `cli.copy-id-isolation`, `cli.base`; `check:published` proves them.

**Model change to review:** `release-capabilities.spec.ts` allowed `since` up to the source version; it now allows the
next minor, because unreleased fixes sit in source at an unchanged version number.

`pnpm check:mcp-examples` compiles 44 examples × both backends × both modes (176) and runs in CI.

## C · Documentation

Fixed: the introductions said nine Quartz families (now generated from the support matrix, en/es/uk); a copy-mode
example used `volt-button`; the headless-backends header still announced 1.4.0 as pending; copy mode did not say the
CSS tokens ship only in `@voltui/components`. `check:examples` now also compiles marked fragments and HTML blocks of
every authored page, checks selectors per mode, CLI commands and CSS imports, and that locales share code.

## D · Onboarding, upgrades, browser failures

- `check:consumer` (21.2.0 and 22): a new account form (native button, Form Field, Input, Select, Combobox, Checkbox,
  Dialog, Toast, theme) in package and copy apps, ng-primitives and Quartz, built with SSR and driven in Chromium.
- `check:upgrade` (CI job `published`): a project made by published CLI 1.4.0, then the source CLI. Nothing changes
  without `--force`; a refusal now says which files were not edited since which CLI copied them.
- **Firefox Toast** — a real defect in all engines tried: Enter on `volt-toast-close` returned focus to the opener,
  which the same Enter then activated. Fixed for Toast and Drawer close, both backends.
- **WebKit Dialog** — upstream: the ng-primitives focus trap wraps only at the last tabbable element in DOM order and
  ignores a `focusout` with no `relatedTarget`; with the macOS default, Tab skips buttons and leaves the modal until the
  next Tab. Isolated in its own test, `test.fail` on macOS WebKit only. Minimal case: a modal with one input followed by
  buttons. Not reported upstream yet. The rest of the dialog test now opens from the keyboard (WebKit does not focus a
  clicked button) and runs.

## E · Agent skills

The catalog moved to `volt-ui-component-selection/reference/catalog.md`, installed with the skill and read only when
needed. Activating all seven: 42 842 → 33 514 bytes (−22 %); selection skill 13 673 → about 4 500 bytes; installed total
41 052 bytes; discovery metadata unchanged (2 340 bytes). Tokens were not measured: no tokenizer is installed, and
bytes / 4 is only an estimate. `find_components` answers: 3 331 → 2 269 bytes (−32 %), unsupported 191 → 76;
`tools/list` grew 8 856 → 9 651 (new parameters). Other responses are within 2 %: no reduction claimed.
Eight agent tasks run through the protocol (`mcp-agent-tasks.spec.ts`). **No language model session was run.**

## F · Recipes

Sample-content policy (`docs/recipes-app.md`): 20 compositions and starters labelled on their page (server HTML, three
languages), on their card and in their source. Found by a 62-route sweep at 360, 820 and 1280 px and fixed: the header
overflowed 123 px at 820 px (it now collapses below `xl` on Recipes), and an install command row overflowed at 360 px in
Ukrainian. Two Glossa keys were added (`gallery.sampleContent`, `gallery.sampleBadge`).

## Findings not fixed

- **Controlled dialog reopened within one frame.** `[(open)]` set to `true` again before change detection has passed the
  `false` back is invisible to Angular's two-way binding: parent `open` stays true with no dialog until set to false.
  Reproduced with CPU throttling and in jsdom. A person cannot be that fast, but a `(closed)` handler that sets
  `open` to true again would be. For its own plan.
- **Copy-and-own without `@voltui/components`** is not possible: the token CSS is not in the CLI registry. Documented;
  whether the CLI should copy it is an owner decision.

## Limits and upstream

Quartz 0.16.0 is still latest and declares Angular `^21`; Quartz stays experimental. The 28 manual AT rows are
untested. Earlier upstream limitations (SSR ids, Quartz OTP server attributes, Navigation Menu) stand. The GitHub and
Glossa MCP servers did not connect; `gh` and Glossa's endpoint were used.

## Semver

Candidates: `@voltui/components` 1.5.0 and `@voltui/cli` 1.5.0 (pending plans 14–16). `@voltui/agent`: **minor**
(0.7.0) under its pre-1.0 policy, because installed skills now include a reference file. No manifest was bumped.

## Verification

Local, 2026-12-04, macOS, no retries. The external disk disconnected during the first full run; every step from that
point was run again.

| Check                                                                                       | Result                                              |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| lint, three typechecks, generated, dogfood, AI docs, docs completeness, contrast, workflows | pass                                                |
| coverage suite                                                                              | 3058 pass, 4 skipped; lines 80.0 %, branches 59.4 % |
| library, copied source, examples, MCP examples, three packs, licenses, published, upgrade   | pass                                                |
| consumer e2e (Chromium) / CLI consumer / Storybook                                          | 27 / 22 / 29 pass                                   |
| consumer e2e, all three browsers (before the final commits)                                 | 80 pass, 1 skipped                                  |
| docs from snapshots: build, SSR, SEO, e2e Chromium + Firefox                                | 184 pass, 258 skipped                               |
| hydration and legacy redirects                                                              | 126 pass                                            |
| Recipes from snapshots: build, SSR, SEO, e2e Chromium + Firefox                             | 600 pass                                            |
| contracts, three browsers                                                                   | 558 pass, 12 skipped                                |
| Angular compat 21 and 22                                                                    | 163 each                                            |
| Quartz consumer 21.2.0 and 22 (22 with `--legacy-peer-deps`)                                | 604 each, 14 skipped                                |
| consumer matrix 21.2.0 (strict) and 22                                                      | pass                                                |

Not clean: `format:check` reports 7 files this branch does not touch. `release:readiness` says `bump-required` for the
three packages (expected: no bump authorized). The onboarding browser checks run in Chromium only.

## Audit remediation ledger

| Finding                                  | State                       | Proof                              | On npm / deployed | Still open                         |
| ---------------------------------------- | --------------------------- | ---------------------------------- | ----------------- | ---------------------------------- |
| Intent search missed Combobox            | fixed for covered phrasings | benchmark                          | no                | unseen phrasings: 22 % top-1       |
| Guidance ignored backend and version     | fixed                       | `mcp-context.spec`, MCP examples   | no                | no model session run               |
| "Nine Quartz families", `volt-*` in copy | fixed                       | generated coverage, examples check | no                |                                    |
| Invented figures could pass as real      | labelled                    | `sample-content.spec`, SSR sweep   | no                | the guard is textual               |
| Toast stays after Enter (Firefox)        | fixed                       | unit + consumer e2e                | no                |                                    |
| Modal Tab escape (WebKit, macOS)         | documented, `test.fail`     | consumer e2e                       | n/a               | report upstream                    |
| Skills loaded the whole catalog          | reduced 22 %                | byte measurement                   | no                | tokens not measured                |
| Quartz does not admit Angular 22         | unchanged                   | consumer matrix                    | n/a               | upstream                           |
| Manual AT, 28 rows                       | untested                    | none                               | n/a               | a person with assistive technology |
