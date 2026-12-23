# Volt UI — Software Design Document (SDD)

**Version:** the one in `packages/volt/package.json` (not repeated here)  
**Status:** Stable  
**Last updated:** 2026-10-16  
**Maintainers:** Volt UI contributors

> Post-v1 design proposal (2026-09-07): [`specs/v2/README.md`](specs/v2/README.md)
> contains the current audit and a bounded evolution plan. This document describes the
> v1 architecture; the new proposal does not imply an implemented or released v2.

---

## 1. Overview

**Volt UI** is an Angular component library inspired by [shadcn/ui](https://ui.shadcn.com). It ships ready-to-copy components that consumers own and customize in their own codebases, combined with a published theme/CSS package (`@voltui/components`) for the design tokens and runtime utilities.

Volt UI is an independent Angular implementation under the `@voltui` scope. It is not affiliated with, derived from, or maintained by PrimeVue Volt UI.

The project exists because the Angular ecosystem lacks a shadcn/ui equivalent: existing solutions such as Spartan/ng are mostly headless directives, while Volt UI provides higher-level, opinionated but customizable components with a built-in theme system.

### 1.1 Core idea

- **For Angular:** first-class support for Angular 21.2+ and 22 (zoneless, standalone components, signals).
- **Two first-class ways to consume it:** import the components from `@voltui/components`, or copy their source into your project with the CLI and own it. Both are supported for the whole 1.x line.
- **Primitive-based accessibility:** accessibility and interaction logic come from [ng-primitives](https://ng-primitives.dev), the Angular equivalent of Radix UI.
- **Tailwind-first styling:** styles are built with Tailwind CSS v4 and `class-variance-authority` (CVA), making variants fast to author and consistent.
- **Theme engine:** multiple color and style presets, switchable at runtime, backed by CSS custom properties.

### 1.2 Distribution model

Volt UI has two consumption paths. They are equals; pick per project.

1. **Package mode:** install `@voltui/components` and import the `Volt*` components, theme CSS and theme provider directly. Upgrades are a version bump; you style with `class` and the theme tokens.
2. **Copy-and-own mode:** install `@voltui/cli`, run `volt init`, then `volt add <component>`. Source files are copied into the consumer's `src/app/ui/` folder, renamed from `volt-*` / `Volt*` to `ui-*` / `Ui*` (selectors, class names and shared helpers alike, by one generic transform), and wired to local imports. You own the code and its upgrades.

Neither is a fallback for the other. Both are exercised on every change by the same consumer fixtures (`e2e/consumer` for the package, `e2e/consumer-cli` for the copy), so a feature that works in one and not the other fails CI.

---

## 2. Goals and Non-Goals

### 2.1 Goals

- Provide a shadcn/ui-like experience for Angular developers.
- Take keyboard, focus and ARIA behaviour from ng-primitives, and test it in real browsers.
- Make components easy to customize: through `class` and tokens in package mode, and because the source lives in the consumer project in copy-and-own mode.
- Support multiple visual presets (colors + styles) without changing component code.
- Offer a first-class CLI for scaffolding and adding components.
- Maintain a docs site with live demos, source snippets, and usage examples.
- Reach v1 with a stable public API, solid test coverage, and hardened overlay/form components.

### 2.2 Non-Goals

- Be a locked, black-box UI kit: whichever mode you use, every component takes `class` and theme tokens, and copy-and-own mode hands you the source.
- Support Angular versions older than v21.
- Maintain a Tailwind v3 configuration (`tailwind.config.js` is intentionally absent).
- Provide every possible component variant out of the box; variants are templates consumers can extend.
- Re-implement low-level accessibility primitives from scratch (ng-primitives handles this).

---

## 3. High-Level Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                       Docs App (volt-ui)                    │
│              AnalogJS + Vite + SSR + Tailwind v4            │
│  Pages: src/app/pages/(components-docs)/docs/components/    │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ imports via `volt` alias
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Library Source (packages/volt)            │
│   Components    Layouts    Themes    Theme provider         │
│   public-api.ts                                             │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ build / copy
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                         CLI (@voltui/cli)                   │
│   init / add / list / clear-cache                           │
│   Transforms volt-* → ui-* and copies source locally        │
└─────────────────────────────────────────────────────────────┘
```

### 3.1 Repository layout

```text
/
├── packages/volt/                 # Publishable Angular library
│   ├── src/lib/components/<name>/ # Component source folders
│   ├── src/lib/layouts/<name>/    # Layout components (e.g. sidebar)
│   ├── src/themes/                # Theme presets and core tokens
│   ├── src/public-api.ts          # Public exports
│   └── package.json               # @voltui/components manifest
├── src/app/                       # AnalogJS docs app
│   ├── pages/(components-docs)/docs/components/<name>.page.ts
│   └── lib/snippets/              # Source and usage snippets
├── cli/                           # @voltui/cli package
│   ├── bin/volt                   # CLI entry
│   ├── lib/core.js                # Copy/transform logic
│   └── generate-manifest.js       # public/manifest.json generator
├── public/manifest.json           # Component manifest
├── e2e/                           # Playwright tests
├── package.json                   # Workspace root
└── vite.config.ts                 # Vite + AnalogJS config
```

---

## 4. Tech Stack

Versions live in `package.json` (the workspace) and `packages/volt/package.json` (the published
library's peer ranges); they are deliberately not repeated here, where they only ever went stale.

| Layer           | Technology                        | Purpose                                                                 |
| --------------- | --------------------------------- | ----------------------------------------------------------------------- |
| Framework       | Angular                           | UI framework, zoneless change detection, standalone components, signals |
| Docs / SSR      | AnalogJS                          | File-based routing, SSR, Nitro preset for Cloudflare Pages              |
| Build tool      | Vite                              | Dev server and production builds                                        |
| Styling         | Tailwind CSS                      | CSS-only configuration, `@theme inline`                                 |
| Primitives      | ng-primitives                     | Accessible behaviors (button, dialog, select, tabs, etc.), pinned       |
| Variants        | class-variance-authority          | Type-safe component variants                                            |
| Class merging   | clsx + tailwind-merge             | Conditional and deduplicated class strings                              |
| Forms           | @angular/forms                    | ControlValueAccessor integration                                        |
| Positioning     | @floating-ui/dom                  | Overlay positioning                                                     |
| Icons           | lumen-icons                       | Icon set                                                                |
| Testing (unit)  | Vitest + @testing-library/angular | Component unit tests                                                    |
| Testing (e2e)   | Playwright                        | Browser and consumer fixture tests                                      |
| Package manager | pnpm                              | Workspace dependency management                                         |
| Deploy          | Wrangler / Cloudflare Pages       | Docs app hosting                                                        |

---

## 5. Component Model

### 5.1 Design rules

Every library component follows these rules:

- **Standalone component** — no NgModules.
- **OnPush change detection** everywhere.
- **Signals API** — `input()`, `output()`, `model()`, `computed()` for derived class strings.
- **Boolean inputs** must use `booleanAttribute`:
  ```ts
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  ```
- **Number inputs** should use `numberAttribute` when relevant (e.g. slider).
- **CVA for variants** — each variant surface is defined with `class-variance-authority` and exported as `<name>Variants`.
- **ng-primitives integration** via direct template directives (`ngpButton`, `ngpInput`) or `hostDirectives` (accordion, tabs, slider, etc.).
- **Form integration** — input, checkbox, switch, toggle, select, slider, textarea implement `ControlValueAccessor` with `NG_VALUE_ACCESSOR`.
- **Class merging utility** — components merge base, variant, and user classes with `clsx` + `tailwind-merge`.

### 5.2 File structure per component

```text
packages/volt/src/lib/components/button/
├── index.ts          # Public barrel export
├── button.ts         # Main component + CVA variants
└── button.spec.ts    # Unit tests (required for v1)
```

### 5.3 Naming conventions

| Scope                | Selector | Class   | File names              |
| -------------------- | -------- | ------- | ----------------------- |
| Library              | `volt-*` | `Volt*` | `button.ts`, `index.ts` |
| Consumer (after CLI) | `ui-*`   | `Ui*`   | `button.ts`, `index.ts` |

### 5.4 Form components

Form components must:

1. Implement `ControlValueAccessor`.
2. Accept `disabled` state and propagate it to ng-primitives directives.
3. Emit changes via the Angular forms API.
4. Remain compatible with reactive and template-driven forms.

---

## 6. Theme System

### 6.1 Philosophy

Components use Tailwind utilities (`bg-primary`, `rounded-md`, `shadow-sm`) instead of arbitrary `var()` values. Theme tokens are CSS custom properties mapped to Tailwind theme keys via `@theme inline`.

### 6.2 Token layers

- **Source variables** (`--volt-*`) — defined in `packages/volt/src/themes/core.css` and preset files. Example: `--volt-shadow-sm`.
- **Tailwind theme mapping** — maps semantic keys to source variables. Example: `--shadow-sm: var(--volt-shadow-sm);`.
- **Semantic variables** — `--background`, `--foreground`, `--primary`, `--secondary`, `--destructive`, `--success`, `--warning`, `--error`, `--info`, etc.

### 6.3 Presets

**Color palettes:**

- `volt` (default) — blue-purple
- `ember` — warm orange-red
- `sage` — green
- `dusk` — purple
- `glacier` — cool blue

**Style presets:**

- `sharp` (default) — moderate border radius
- `soft` — larger radius
- `brutal` — no radius, heavy borders
- `ghost` — minimal, transparent
- `retro` — classic aesthetic

### 6.4 Applying themes

Import the bundled theme CSS:

```css
@import '@voltui/components/themes.css';
```

Provide the theme at bootstrap:

```ts
import { provideVoltTheme } from '@voltui/components';

bootstrapApplication(AppComponent, {
  providers: [provideVoltTheme({ color: 'volt', style: 'sharp', dark: false })],
});
```

Or apply dynamically:

```ts
import { applyVoltTheme } from '@voltui/components';
applyVoltTheme({ color: 'ember', style: 'soft', dark: true });
```

The provider sets `data-color`, `data-style`, and the `.dark` class on the document element.

---

## 7. CLI

The CLI package is `@voltui/cli` located in `cli/`.

### 7.1 Commands

| Command                                         | Description                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `volt init [target-dir]`                        | Scaffolds the local `ui/` folder with an `index.ts`.                                                    |
| `volt add <component> [target-dir] [--install]` | Copies a component and its local dependencies, transforms naming, and optionally installs runtime deps. |
| `volt add <component> [target-dir] [--dry-run]` | Prints the files that would be copied without writing.                                                  |
| `volt add <component> [target-dir] [--force]`   | Allows overwriting existing copied files. Default behavior refuses overwrite.                           |
| `volt list`                                     | Lists components from `public/manifest.json`.                                                           |
| `volt clear-cache`                              | Clears `~/.volt-ui/cache`.                                                                              |

### 7.2 Copy / transform behavior

1. Reads source from `packages/volt/src/lib` (local copy workflow).
2. Replaces `volt-` selectors with `ui-`.
3. Replaces `Volt*` / `volt*` identifiers with `Ui*` / `ui*`.
4. Rewrites `from 'volt'` imports to local `./index`.
5. Updates the target `index.ts` barrel.
6. Refuses to overwrite existing files unless `--force` is passed.
7. Installs runtime dependencies if `--install` is passed: `ng-primitives`, `class-variance-authority`, `clsx`, `tailwind-merge`.
8. Supports `--dry-run` to preview the file plan without creating directories, writing files, or installing packages.

### 7.3 Manifest

`public/manifest.json` is generated by `cli/generate-manifest.js` and describes:

- Available components and layouts.
- Files per component.
- Version.
- Transitive dependencies detected automatically from source imports (`'volt'` alias and relative imports across component/layout folders).

Run `pnpm manifest` to regenerate it after component changes.

### 7.4 Known limitations

- Dependency mapping relies on explicit cross-component imports in source files; components that are only used together in demos but not imported in source must still be added manually if needed.
- Adding multiple components is supported, but dependency mapping still comes from the manifest and explicit source imports.

---

## 8. Documentation App

The docs app is an AnalogJS application using file-based routing.

### 8.1 Routes

- Component docs live at `src/app/pages/(components-docs)/docs/components/<name>.page.ts`.
- Getting-started and other content pages live under `src/app/pages/(getting-started)/docs/`.

### 8.2 Demo page anatomy

A typical component demo page:

- Imports the library component via the `volt` alias.
- Uses a `CodePanel` component to display source and usage snippets.
- Imports raw source from `src/app/lib/snippets/index.ts`.
- Imports usage examples from `src/app/lib/snippets/usage.ts`.

### 8.3 Snippet system

- `src/app/lib/snippets/index.ts` — exports raw component source files (`*.ts?raw`) for the "Copy code" feature.
- `src/app/lib/snippets/usage.ts` — exports usage examples for every public component.

When adding or editing a component, both snippet files must be updated.

---

## 9. Testing Strategy

### 9.1 Unit tests

- **Runner:** Vitest.
- **Setup:** `test-setup.ts` configures zoneless `TestBed`, jest-dom matchers, and common DOM mocks (`matchMedia`, `ResizeObserver`, `getAnimations`).
- **Library tests:** live next to components in `packages/volt/src/lib/components/**/*.spec.ts`.
- **App tests:** live in `src/app/**/*.spec.ts`.
- **Pattern:** prefer `@testing-library/angular` `render()` + `screen` + `userEvent` over manual `TestBed` wiring.

### 9.2 E2E tests

- **Tool:** Playwright.
- **Main config:** `playwright.config.ts` — tests the docs app in Chromium and Firefox.
- **Consumer config:** `playwright.consumer.config.ts` — tests the built library inside a fixture Angular app.
- **Coverage:** smoke tests on demo pages and overlay behavior (select, popover, dropdown, tooltip, dialog, drawer).

### 9.3 CLI tests

- `cli/tests/core.spec.js` covers `transformContent`, manifest loading, `initProject`, `copyComponent`, dependency copying, overwrite protection, `--force`, and `--dry-run`.

---

## 10. Quality Tooling and CI/CD

### 10.1 Local checks

```bash
pnpm lint          # ESLint for .ts and .html
pnpm typecheck     # tsc --noEmit, then ngc for strict template checks
pnpm test:run      # Vitest unit tests
pnpm build:lib     # ng-packagr library build
pnpm test:e2e:ci   # Build + Playwright smoke tests
```

### 10.2 Lint and format

- **ESLint:** `eslint.config.js` uses `@eslint/js`, `typescript-eslint`, `angular-eslint`, `prettier`.
  - Valid component prefixes: `app`, `volt`, `ui`.
  - `cli/` is ignored by the root config (CLI has its own package).
- **Prettier:** formats TS, HTML, CSS, SCSS, JSON, MD.
- **Husky:** pre-commit runs `lint-staged`; commit-msg hook is present but currently disabled.

### 10.3 GitHub Actions

- **CI** (`.github/workflows/ci.yml`): lint, typecheck, unit tests, library build, CLI pack, Playwright install, e2e smoke + consumer tests.
- **Deploy** (`.github/workflows/deploy-cloudflare-pages.yml`): lint, typecheck, unit tests, lib + app build, deploy to Cloudflare Pages.

---

## 11. Public API Surface

The library currently exposes 41 component groups plus one layout from `packages/volt/src/public-api.ts`:

- **Basic:** button, badge, input, search, autofill, textarea, card
- **Form:** checkbox, radio, switch, toggle, form-field, select, slider, range-slider, input-otp, file-upload, combobox, date-picker, listbox
- **Overlays:** tooltip, dialog, drawer, popover, dropdown-menu, toast
- **Navigation:** navigation-menu, tabs, accordion, breadcrumbs, pagination, toolbar, sidebar (layout)
- **Data / Feedback:** avatar, separator, progress, meter, toggle-group, skeleton, table, resizable
- **Theming:** theme provider and utilities

The public API is frozen as of `1.0.0` — see §12.0 for the post-v1 stability policy.

---

## 12. Stability Policy

Volt UI reached `1.0.0` on 2026-08-06. The road there (form/overlay hardening, full test
coverage, CLI robustness, documentation completeness, theme polish, bundle/perf audits,
API freeze) is recorded in [`CHANGELOG.md`](./CHANGELOG.md) release-by-release — see the
`[0.5.0]` through `[1.0.0]` entries — rather than duplicated here as a roadmap.

### 12.0 Post-v1 stability policy

- **Breaking changes only happen in a major version bump.** The public API frozen at
  `1.0.0` (inventoried in `specs/api-freeze-0.9.md`) will not change incompatibly in any
  `1.x` release.
- **New features land in minor releases** (`1.1.0`, `1.2.0`, ...): new components, new
  optional inputs/outputs, new CVA variants that don't change existing defaults.
- **Fixes land in patch releases** (`1.0.1`, `1.0.2`, ...): bug fixes, accessibility
  corrections, and internal refactors that don't change the public contract.
- `beta` components may still gain forms/keyboard/accessibility hardening in minor or
  patch releases without that counting as a breaking change, as long as the existing
  public API keeps working. Moving a component from `beta` to `stable` is a documentation
  change, not an API change, and never requires a major bump on its own.
- A component is considered `stable` only when its public API is documented, source-copy
  output is usable, forms/keyboard behavior is tested where applicable, and known
  accessibility caveats are documented. See [`COMPONENT_STATUS.md`](./COMPONENT_STATUS.md)
  for the current label per component.
- User-facing detail (semver promise, Angular-major support policy) lives in the docs
  "Versioning & stability" page; this section is the source-of-truth for contributors.

---

## 13. Contribution Notes for Agents

When modifying this codebase:

1. Read `AGENTS.md` for the latest conventions and commands.
2. Components live in `packages/volt/src/lib/components/<name>/`.
3. Update `packages/volt/src/public-api.ts` for new public exports.
4. Add/update the demo page in `src/app/pages/(components-docs)/docs/components/<name>.page.ts`.
5. Add/update snippet exports in `src/app/lib/snippets/index.ts` and `src/app/lib/snippets/usage.ts`.
6. Add real unit tests using `@testing-library/angular` or `TestBed`.
7. Run `pnpm typecheck`, `pnpm lint`, `pnpm test:run`, and `pnpm build:lib` before committing.
8. Regenerate the CLI manifest with `pnpm manifest` when component files change.
9. Keep this SDD in sync if architecture, scope, or conventions change.

---

## 14. Glossary

| Term          | Meaning                                                               |
| ------------- | --------------------------------------------------------------------- |
| CVA           | `class-variance-authority` — type-safe class variant generator.       |
| CLI           | `@voltui/cli` — command-line tool for copying components.             |
| ng-primitives | Headless, accessible Angular primitives used as the behavioral layer. |
| OnPush        | `ChangeDetectionStrategy.OnPush` — used in every component.           |
| Preset        | A pre-defined color or style theme (e.g. `volt`, `sharp`).            |
| SDD           | This Software Design Document.                                        |
| shadcn/ui     | React UI library that popularized the copy-paste component model.     |
| Zoneless      | Angular change detection without `zone.js`, relying on signals.       |
