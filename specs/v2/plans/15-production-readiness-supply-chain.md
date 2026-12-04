# Plan 15 — Production readiness and supply-chain hardening

**Status:** implemented on `feat/production-readiness-supply-chain`; manual AT pending; not merged, published or deployed.
**Entry:** `2799fd33ea5369ee8bcbe95bb625395d5b44ddb9` (merge of #282), local `main` equal to `origin/main`.

## Entry state

#282 was merged with every PR check green. The `main` push run for it (47292583936) was still running when work started
(the owner asked to proceed) and finished red: one unit test,
`ngp-and-quartz-coverage` → quartz combobox → "selects from supplied results with the keyboard and closes". That is the
defect of workstream E, so it is fixed here. The run was not re-run: a green run on `main` deploys production.

## Scope

A deterministic CI catalogs · B Actions pinning · C workflow trust boundaries · D dependencies, licenses, provenance ·
E Quartz Combobox manual filtering · F Input OTP naming · G cross-browser reliability · H manual AT procedure ·
I release readiness. Exclusions: those of the request (no new families, engines, redesigns, publication or deployment).

## Acceptance criteria

The twenty items of the request's "Definition of done".

## New dependency (GUARDRAILS rule 10)

`yaml@^2.9.1` (dev only, already in the lockfile transitively): the workflow policy check must read job permissions,
conditions and triggers as data. Matching them with text searches is what the request rules out, and a hand-written
YAML reader would be a second parser to trust.

## Execution record (2026-12-04)

Branch `feat/production-readiness-supply-chain`. Main CI before: run 47292583936 red (one unit test, the Combobox
defect below). After (pull request #283, commit `36d0eef`): CI and Contract Evidence green on the first run, with the three deploy jobs skipped.

### A · Deterministic catalogs

- Snapshots → `serve-i18n-fixtures.mjs` → `VITE_I18N_REMOTE` → both apps. Docs `build`, `e2e` and `ssr` now use them
  (Recipes already did) through `.github/actions/i18n-fixtures`.
- Proof it reaches the built apps: `check:i18n-origin` requires the URL in server output and client bundle; the SSR
  jobs require the fixture server to have been asked before any browser runs; Playwright aborts and fails on any
  browser request to live Glossa. Negative cases in `scripts/i18n-snapshots.spec.mjs`.
- Found on the way: the Recipes worker imports `dist/apps/recipes/ssr/main.server.js`, so the check reads both; the
  live URL legitimately remains in fixture builds as the dead fallback.
- Deployments require live Glossa. Weekly `i18n-freshness.yml` reports drift. Snapshots were rewritten once in
  canonical (sorted) form; content equalled live Glossa.

### B · Action pins

| Action                    | Release | Commit                                     |
| ------------------------- | ------- | ------------------------------------------ |
| actions/checkout          | v6.1.0  | `d23441a48e516b6c34aea4fa41551a30e30af803` |
| actions/setup-node        | v7.2.0  | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| pnpm/action-setup         | v6.1.1  | `73e46992e05b19abd31f2f3c20e0e7370d762115` |
| actions/cache             | v6.1.0  | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` |
| actions/upload-artifact   | v7.0.2  | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| actions/download-artifact | v8.0.2  | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |

Resolved from each official repository; each is what the previous major tag pointed at. Dependabot also covers the
composite actions and groups Action updates.

### C · Trust boundaries

Changed: default `contents: read` in `ci.yml`; `persist-credentials: false` on every checkout; the dispatch input of
Contract Evidence reaches the script through the environment; `check:workflows`. Reviewed, no defect established:
Storybook deploys the artifact of its own run (same commit); Docs and Recipes rebuild in their deploy jobs; the
publishing job restores no cache or artifact; pull-request caches cannot be restored by `main`; the release guard is
unchanged. Owner-side settings: `RELEASING.md` "Workflow policy".

### D · Dependencies, licenses, provenance

- Published trees (isolated `npm install` of npm latest, `npm audit`, npm 10.9.8): components 1.4.1 (15 packages,
  peers excluded), CLI 1.4.0, agent 0.6.1: **0 vulnerabilities**.
- `npm audit signatures`: registry signatures and attestations verified (14/6, 1/1, 1/1). The three SLSA payloads name
  this repository, `release.yml`, `refs/heads/main`, commit `32cae4d` — equal to npm `gitHead`.
- Workspace (`pnpm audit`): before 30 advisory entries (1 critical, 22 high), after 23 (0 critical, 18 high). Updated in
  range: ws 8.23.1, terser 5.51.4, node-forge 1.4.4, cross-spawn 7.1.2, tar 7.5.24.

| Remaining (version)                  | Severity      | Path                               | Why it stays                                     |
| ------------------------------------ | ------------- | ---------------------------------- | ------------------------------------------------ |
| tar 7.5.24 (GHSA-25mm-r35j-6hgm +17) | high/moderate | analogjs > nitropack > @vercel/nft | fixed in 8.x, a major the parent does not accept |
| ws 8.21.0 (GHSA-37g9-w4hg-h9qr)      | high          | wrangler > miniflare               | exact pin upstream; local preview server         |
| minimatch 10.2.6, glob 13.0.7        | moderate      | analogjs > nitropack > @vercel/nft | fixed only in the next major                     |
| esbuild 0.27.7 (GHSA-g7r4-m6w7-qqqr) | low           | analogjs > vite-plugin-nitro       | 0.28 is outside the parent's range               |

All are build or preview tooling, absent from every published package. Reachability was judged from the path, not
exploited or traced in code. The publishing job installs them but runs none of the preview servers.
Licenses: `check:licenses` green on the three tarballs. Not a legal audit.

### E · Quartz Combobox

Cause: Quartz 0.16 queues `collection.first()` on an animation frame per keystroke; an arrow pressed before it ran was
undone. Fix: the adapter queues a later frame that restores the navigated option (`activeId` / `setActive`).
Evidence: with frames held, 3 jsdom cases failed on Quartz before; 20 remote-result tests × 25 runs pass. Browser:
with the fix removed 6/6 Quartz instances fail (package and copy, three engines); with it 120/120 (× 20, no retries).
Per-item disabled options do not exist in the `items` API, so that case does not apply. Not reported upstream yet.

### F · Input OTP

`aria-label`, `ariaLabel` (precedence), `aria-labelledby`, `aria-describedby`, `id`, `aria-invalid` on the one input,
both backends and both distribution modes (shared contract + packed consumers by accessible name). `ariaLabel` now
defaults to `''`. With Quartz the id and invalid state are written after render (not in server HTML).

### G · Browsers and discovery

- WebKit empty state: macOS preference (Tab skips buttons); the test uses Option+Tab there. Not skipped.
- Firefox i18n (2): a **real defect** — bare `/docs` rendered empty because equal route segments sort differently per
  engine. Fixed with `canMatch`; the old `fixme` is gone.
- Firefox theme studio: `clipboard-read` does not exist; the copied text is captured instead (proves the payload, not
  the system clipboard). Chromium still reads the real clipboard.
- Discovery: the docs config also collected the Quartz, onboarding, starters and tarball suites (always skipped
  there), and the consumer config collected the tarball spec. Fixed; `scripts/playwright-inventory.spec.mjs` requires
  every spec to belong to exactly one config.

| Config                        | Chromium | Firefox | WebKit | Specs                          |
| ----------------------------- | -------- | ------- | ------ | ------------------------------ |
| docs                          | ✓        | ✓       |        | `e2e/*.spec.ts` (non-consumer) |
| recipes                       | ✓        | ✓       |        | `e2e/recipes`                  |
| contracts                     | ✓        | ✓       | ✓      | `e2e/contracts`                |
| quartz-consumer               | ✓        | ✓       | ✓      | `e2e/quartz-consumer`          |
| consumer, CLI                 | ✓        | opt-in  | opt-in | `e2e/consumer*.spec.ts`        |
| tarball, onboarding, starters | ✓        | ✓       | ✓      | run by `check-consumer.mjs`    |
| storybook                     | ✓        |         |        | `e2e/storybook`                |

Expected failures kept: Navigation Menu hover/Escape (upstream). Skips: platform (`TAB_SKIPS_BUTTONS`, clipboard,
forced colours, axe on one Firefox section), server-dependent suites under `vite preview`, the Quartz-only timing case.

**Inherited, not fixed:** in `test:e2e:consumer` with all browsers, "opens overlay components" (Firefox, toast still
visible after Enter on close) and "dialogs: controlled form modal" (WebKit) fail 5/5 on this branch and 5/5 on
`2799fd33`. CI runs that suite in Chromium only. Not diagnosed.

### Local verification

lint, typechecks (app, Recipes, Storybook), every `check:*`, coverage (225 files, 3005 pass, 5 skipped; lines 79.9 %,
branches 58.8 %), CLI 313, copied source, examples, packs, licenses, published, Storybook build + 29 smoke, both apps
from snapshots (SSR, SEO, hydration/redirects 140, docs e2e Chromium+Firefox 184 with 258 skipped, Recipes 600),
contracts 558 (12 skipped), Quartz consumer 21.2.0 and 22 (604 each, 14 skipped; 22 with `--legacy-peer-deps`),
consumer 21.2.0 and 22, Angular compat 21 and 22 (163 each), CLI consumer 65, npm consumer 75 + the 2 above.
`format:check` still reports files that already failed on `main`. Bundle (packed consumer): minimal 56.6 kB gzip JS,
composition 157.9 kB, within the recorded thresholds.

### H · Manual accessibility

28 rows, **none tested with assistive technology**. Procedure, routes and record template in
`docs/quality/manual-a11y-checklist.md`.

### I · Release

npm = source versions: components 1.4.1, CLI 1.4.0, agent 0.6.1, with GitHub Releases. `release:readiness`:
`bump-required` (minor) for components and CLI — expected, no bump authorized; agent `none`. Candidates 1.5.0 / 1.5.0.
Dry run publishes nothing. The deployed MCP still advertises 1.3.3 / 1.3.3 / 0.6.0 (`check-site-freshness`:
`refresh=true`): the `main` runs after the publication were red, so no deploy happened. Freshness contracts:
`scripts/site-freshness.spec.mjs` and `release.spec.mjs` pass; no change.

### Upstream and not done

Quartz 0.16.0 is still latest and declares Angular `^21` (strict install on 22: `ERESOLVE`). GitHub MCP and Glossa MCP
were unavailable; no translation was written. No new page copy.
