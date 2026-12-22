---
name: volt-ui
description: >
  Entry point for Volt UI, an Angular component library (Tailwind v4, signals) on a choice of
  headless backend: ng-primitives (default) or Quartz.
  Use when a project imports from '@voltui/components' or has copied Volt source under src/app/ui,
  or the user asks for UI in an app that uses Volt. Routes to the specialised volt-ui-* skills and
  to the Volt MCP server, which is the source of exact component APIs.
---

# Volt UI

Accessible Angular **atoms**; the app keeps its layout, icons, state and domain components.

## Four rules

1. **Volt first.** Before writing UI, check whether Volt already owns the responsibility
   (`volt-ui-adoption`). Do not rebuild Button, Card, Input, Badge, Alert, Tabs or an overlay with
   raw Tailwind, and do not import `ng-primitives` or `@quartz-headless/*` to get around Volt.
2. **The MCP server is the source of exact facts.** Selectors, inputs, outputs, variants, status and
   examples change between releases. Ask the `volt-ui` MCP server (`list_components`,
   `find_components`, `get_component`, `get_usage_example`, `find_compositions`) instead of recalling
   them. Never invent an input. It describes the source, which can be ahead of npm even under the
   same version number: pass `componentsVersion` / `cliVersion`. A `confidence: "low"` match is a guess. Offline: the reference files, the
   source or `npx @voltui/cli list`.
3. **Match the project's mode.** Package mode imports `Volt*` from `'@voltui/components'` and uses
   `volt-*` selectors. Copy mode has `Ui*` classes and `ui-*` selectors under `./ui`. Check which
   (`volt-ui-distribution`) before writing a single import.
4. **Match the project's backend.** ng-primitives (default) or Quartz (`volt.json`,
   `@voltui/components/quartz`); pass `backend` to the MCP. Never mix them; neither is required.

## Which skill

| You are about to…                                                  | Load                          |
| ------------------------------------------------------------------ | ----------------------------- |
| build any UI: buttons, cards, lists, states                        | `volt-ui-adoption`            |
| choose between two similar components                              | `volt-ui-component-selection` |
| build a form, validation, a select or a search                     | `volt-ui-forms`               |
| open a dialog, drawer, popover, menu, tooltip or toast             | `volt-ui-overlays`            |
| change colours, size, spacing or theme; override a component       | `volt-ui-styling`             |
| install, update or copy components; unsure of the import or prefix | `volt-ui-distribution`        |
| install a Recipes block, layout, pattern or starter; pick backend  | `volt-ui-distribution`        |

Accessibility comes with the components: use them as documented.

<!-- volt:digest:start -->

- Volt first: reuse an existing atom before hand-building UI; never import `ng-primitives` to bypass Volt.
- The `volt-ui` MCP server is the source of exact selectors, inputs, status and examples (`find_components`, `get_component`, `get_usage_example`); never invent an input.
- Match the project's mode: package (`Volt*`, `'@voltui/components'`) or copy (`Ui*`, `./ui`).
- Match the project's backend: ng-primitives (default) or Quartz (`volt.json`, `@voltui/components/quartz`); pass `backend` to the MCP tools and never mix them.

<!-- volt:digest:end -->
