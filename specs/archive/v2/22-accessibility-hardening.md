# Plan 22 — Accessibility hardening and WCAG 2.2 AA assurance

**Entry:** `15dfbbad` (head of `feat/production-reliability-release-validation`, Plan 21; this branch is cut from it so the two do not conflict).
**Branch:** `feat/accessibility-hardening-wcag22`.
**Status:** done with open items (see "Open questions"); pull request open, not merged, not published, not deployed.

Source: the assisted accessibility audit of 2026-12-11 (32 finding ids on Home, Introduction, Components and Theme
Studio). The report is the auditor's and is not committed. Plan 21's work is kept as it is.

No dependency is added (GUARDRAILS rule 10), no version is changed, no component family or engine is added.

## Semver classification

- **Patch-compatible**: `bg-primary-hover` / `bg-destructive-hover` utilities (additive, same default look direction); Textarea default border token; press-time selection deferral in Tabs and Radio; date-picker cells give their row `role=row`; resizable handle default name `Resize` (overridable); slider forwards a host `aria-label`; `volt-button` dev-mode warning; library demo and doc fixes.
- **Behaviour change worth a note**: the ng-primitives navigation menu list no longer carries `role="menubar"` (it owned no menu items, which is invalid ARIA); links and triggers keep their roles. Consumers asserting `role=menubar` must update; the Quartz entry never had it.
- Site-only: skip link, header, catalog cards, scroll regions, pause control, Theme Studio validation, copy announcements.

## Workstreams

|                                  | Result                                                       | Evidence                                |
| -------------------------------- | ------------------------------------------------------------ | --------------------------------------- |
| A contrast of interactive states | hover fills derived, shared maths with Theme Studio, borders | `interactive-contrast.spec.ts`          |
| B pointer cancellation           | Tabs and Radio defer selection to the click                  | `two-engine-pointer-cancel.spec.ts`     |
| C names and focus ownership      | links not focusable hosts; groups named                      | unit, dogfood rule, `a11y-site.spec.ts` |
| D catalog semantics              | one link per card, no nested interactives                    | `a11y-site.spec.ts`                     |
| E shared navigation              | header at 320 px, skip link, dark-mode state, language       | `a11y-site.spec.ts`, unit               |
| F keyboard scrolling             | `appScrollRegion`, editor scroller                           | `a11y-site.spec.ts`                     |
| G Theme Studio                   | hex validation, headings, one main                           | unit, e2e                               |
| H pause and motion               | pause control                                                | unit                                    |
| I status messages                | copy results announced; manual rows 32-36                    | unit; checklist                         |
| J families                       | 43 families × 2 engines × light/dark swept; 7 library fixes  | `a11y-components.spec.ts`               |
| K regression architecture        | axe + structural checks with negative controls, 3 browsers   | `a11y-site.spec.ts`                     |
| L re-audit                       | four routes × en/es/uk × 3 browsers, 320 px, dark, overlays  | ledger                                  |

The remediation ledger is `specs/v2/evidence/plan-22/ledger.md`.

## Open questions

- Screen-reader behaviour is untested (checklist rows 32-36 open, with 1-31).
- The component sweep runs in Chromium and Firefox; WebKit runs the site spec only.
- Vertex (`vertex-editor-lite`) is third party: its low-contrast default colours and unfocusable scroller are
  worked around in `packages/shared/components/code-editor.ts`; worth reporting upstream.
