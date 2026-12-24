# Plan 23 — Quartz native integration and architecture consolidation

**Entry:** `b6e6191f` (`main` after PRs #311–#313). **Branch:** `feat/quartz-native-integration-architecture`.
**Status:** implemented; pull request open, not merged, not published, not deployed. Manual accessibility checks
pending (see "Not done").

**Upstream:** `@quartz-headless/core` and `primitives` 0.17.0 from npm (provenance attested); integrity recorded in
[`evidence/plan-23/README.md`](../../v2/evidence/plan-23/README.md). Not modified, not vendored.

No new dependency. No component family, selector or public export removed. ng-primitives stays the default backend and
Quartz stays optional and experimental.

## Versions and semver

| Package              | From  | To    | Why                                                                 |
| -------------------- | ----- | ----- | ------------------------------------------------------------------- |
| `@voltui/components` | 1.5.1 | 1.6.0 | additive inputs and a component; Quartz optional peers move to 0.17 |
| `@voltui/cli`        | 1.5.1 | 1.6.0 | copies the new shared files; installs Quartz 0.17                   |
| `@voltui/agent`      | 0.7.0 | 0.7.1 | skill text only                                                     |

- **Additive:** `volt-virtual-options`; `virtual`, `itemSize`, `itemDisabled` on Combobox; `index` on Select item;
  overlay inputs on the Quartz entry; `container` on Quartz Select and Combobox; `scrollToOption` / `allOptions` on
  Quartz Select.
- **Upgrade note:** Quartz-entry users update both Quartz packages to `^0.17.0`.
- **Behaviour (Quartz entry):** a tooltip with no `scrollBehavior` bound hides on scroll (Quartz 0.17's default);
  the upstream 0.17 changes apply (Form Field `aria-invalid` once touched or submitted, toast live-region placement,
  focus return on toast dismissal, collection keys follow rendered order).

## Workstreams

| Workstream              | Result                                                                                   | Evidence                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Quartz 0.17.0           | dev deps, optional peers, CLI requirements; strict installs; legacy-peer fallbacks gone  | `check-quartz-consumer` 21.2.0 and 22                        |
| A overlays              | offset, flip, shift, container, scroll, anchor, submenu placement, arrow padding         | `two-engine-overlay-options.spec.ts`                         |
| B virtualization        | opt-in Select and Combobox on **both** engines, one engine-free list                     | `ngp-and-quartz-virtual.spec.ts`, the browser contract above |
| C toast queue           | Quartz `setCapacity(position, { policy: 'retain-newest' })`; Volt keeps presentation     | `toast-queue.spec.ts`, `two-engine-toast.spec.ts`            |
| D workarounds           | inventory below                                                                          |                                                              |
| E consolidation         | one id service, one virtual list, one overlay-option translation, shared types           | `lib/overlay-types.ts`, `virtual-options.ts`                 |
| F API differences       | `contract-exceptions.json` narrowed; the generators fail on an unrecorded or stale entry | `pnpm generate:api-reference`, `generate:backend-support`    |
| H docs and distribution | docs (en/es/uk), 1k / 10k demo, stories, skills, release capabilities, manifest, CLI     | `check:generated`, `check:examples`, `check:copied-source`   |

Entry isolation is unchanged: the primary entry imports no Quartz and the Quartz entry no ng-primitives.

## Workaround inventory

| Workaround (0.16.0)                                        | Now                  | Reason                                                                                    |
| ---------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------- |
| Volt toast queue (`maxVisible` = `MAX_SAFE_INTEGER`)       | **Removed**          | `retain-newest` capacity                                                                  |
| Combobox counter-`requestAnimationFrame` highlight         | **Removed**          | Quartz re-activates after render and respects later navigation; the regression tests pass |
| `VoltQuartzIds` service                                    | **Removed**          | duplicate of `injectVoltId`                                                               |
| Fixed 4 px arrow padding                                   | **Removed**          | `calculateArrowGeometry` is public                                                        |
| `--legacy-peer-deps` fallbacks for Angular 22              | **Removed**          | 0.17 peers                                                                                |
| Exposed-input gaps (container, flip, shift, anchor, …)     | **Simplified**       | a translation to `OverlayOptions` instead of omissions                                    |
| `replaceQuartzIds` (Tabs, Accordion, Listbox, Select ids)  | Retained (Volt)      | consumers know the `volt-*` ids                                                           |
| Combobox popup width and shift                             | Retained (upstream)  | the popup still anchors to the input                                                      |
| Combobox typed-text and caret restoration                  | Retained (upstream)  | typing still clears the selection and rewrites the input                                  |
| Combobox own filtering, live region, value accessor        | Retained (Volt)      | Volt's contract: no double filtering of remote results, one announcement region, one CVA  |
| Submenu close (`submenu-close.ts`)                         | Retained (upstream)  | removing it fails `two-engine-dropdown.spec.ts` on 0.17.0                                 |
| Tooltip focus-descendant `aria-describedby`                | Retained (Volt)      | the host is not the focused control                                                       |
| `w-max` tooltip, menu `closed` guard, item own-element act | Retained, unverified | recorded on 0.16.0, not re-reproduced on 0.17.0                                           |

## Decisions

- Virtualization is one engine-free component (`volt-virtual-options`) at the library root, used by both engines through
  each engine's own virtual-selection API. It is not a new family and no existing template changes.
- Fixed row height, unique values, loaded records only. Variable heights, groups and remote pagination are not supported.
- Toast capacity is set only for the placements `VoltToastService` uses, so an application's own Quartz toasts elsewhere
  keep Quartz's default behaviour. An application that shares a placement shares its capacity.
- A notification still playing its exit keeps its slot (ng-primitives' rule); this is presentation in the container, not
  a second queue.

## Not done

- **Recipes compositions were not changed.** A composition that uses `virtual` would not compile against the npm package
  until 1.6.0 is published; do it after the release.
- **No new admin-style consumer fixture.** The existing packed-consumer projects and the new browser fixture cover the
  pieces; they do not assemble them into one application.
- **Manual checks pending:** screen-reader pass of virtualized Select / Combobox and of the overlay options
  (`aria-posinset` / `aria-setsize` are asserted automatically only); browser Autofill. No WCAG claim is made.
- Upstream findings 4–7 of `docs/headless-backends.md` were not re-reproduced on 0.17.0.
- WebKit visual parity of `sidebar` and `tabs` fails locally on `main` too.
- `pnpm format:check` reports files this branch does not touch, as `main` does; CI does not run it.
