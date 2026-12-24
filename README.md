<div align="center">

<img src="./docs/readme-banner.svg" alt="Volt UI — Angular UI atoms you can make your own. Accessible components for Angular 21.2 and 22, available as an npm package or copy-and-own source." width="100%" />

<br/>

**Accessible, themeable Angular components—install them from npm or copy the source and make them yours.**

Built with signals, Tailwind CSS v4, CVA and [ng-primitives](https://ng-primitives.dev).

<br/>

### Angular components you install from npm or copy into your project

Works with **Angular 21.2+ and 22** · documented in **English, Spanish and Ukrainian** ·
**[what changed in each release](./CHANGELOG.md)** · **[upgrade notes](./MIGRATION.md)** ·
**[versioning policy](https://voltui.dev/docs/versioning)**

<br/>

[![npm — components](https://img.shields.io/npm/v/@voltui/components?style=for-the-badge&logo=npm&logoColor=white&label=components&color=6366F1)](https://www.npmjs.com/package/@voltui/components)
[![npm — cli](https://img.shields.io/npm/v/@voltui/cli?style=for-the-badge&logo=npm&logoColor=white&label=cli&color=6366F1)](https://www.npmjs.com/package/@voltui/cli)
[![Angular 21 · 22](https://img.shields.io/badge/Angular-21%20%C2%B7%2022-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev)
[![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

[![Components](https://img.shields.io/badge/components-44-8B5CF6?style=for-the-badge)](https://voltui.dev/docs/components)
[![CI](https://img.shields.io/github/actions/workflow/status/Andersseen/volt-ui/ci.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI&branch=main)](https://github.com/Andersseen/volt-ui/actions/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-22C55E?style=for-the-badge)](./LICENSE)
[![Stars](https://img.shields.io/github/stars/Andersseen/volt-ui?style=for-the-badge&logo=github&logoColor=white&color=F59E0B)](https://github.com/Andersseen/volt-ui/stargazers)

<br/>

**[🌐 Live Docs](https://voltui.dev)** · **[📦 Components](https://voltui.dev/docs/components)** · **[🎨 Theme Builder](https://voltui.dev/create-theme)** · **[🤖 AI / MCP](https://voltui.dev/docs/mcp)** · **[📖 Docs](https://voltui.dev/docs/introduction)** · **[📚 Storybook](https://storybook.voltui.dev)**

</div>

---

## 💡 What is Volt UI?

Volt UI is an independent Angular component library **inspired by [shadcn/ui](https://ui.shadcn.com)**.
It provides the **atoms** — buttons, inputs, cards, badges, tabs, form fields, alerts, overlays — and
leaves everything that makes your product yours to your app: layouts, identity, icons, motion,
state and domain components.

There are two first-class ways to use it. Pick per project; both are supported for the whole 1.x line.

|           | **Package mode** — `@voltui/components`              | **Copy-and-own mode** — `@voltui/cli`                 |
| --------- | ---------------------------------------------------- | ----------------------------------------------------- |
| You get   | `VoltButton`, `VoltCard`… imported from npm          | `UiButton`, `UiCard`… copied into `src/app/ui`        |
| Updates   | `npm update` — centralized, one version across apps  | You own the source; re-copy when you choose           |
| Customize | `class` (merged with `cn()`), variants, theme tokens | Edit the component itself                             |
| Best for  | Several apps sharing the same atoms and behavior     | Apps that want full control and no long-term coupling |

- 🎨 Restyle through **Tailwind v4 tokens** and `class` instead of fighting a theming API.
- ♿ Keyboard, focus and ARIA behavior come from ng-primitives, on the native elements you write.

> **Why it exists** — Angular has strong headless and enterprise UI options, but few focused on the shadcn-style _"copy the component and own it"_ workflow. Volt UI fills that gap with modern Angular patterns (21.2+ and 22): standalone components, `OnPush`, signals, zoneless compatibility, `ng-primitives` accessibility behavior, and Tailwind v4 tokens.

> _Naming note: this project is not affiliated with PrimeVue Volt UI. Here, Volt UI is an independent Angular implementation for the `@voltui` packages and CLI._

---

## ✨ Highlights

|                                |                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| ⚡ **Package or copy**         | Import from npm for shared updates, or copy the source with the CLI and own it.                             |
| ♿ **Accessibility, tested**   | Keyboard, focus and ARIA, checked in three browsers; [no screen-reader session yet](#accessibility).        |
| 🎨 **25 theme combinations**   | 5 color × 5 style presets, plus dark mode, driven by Tailwind v4 tokens.                                    |
| 🧩 **44 components**           | Forms, overlays, feedback, navigation, data display — see the [catalog](#-component-catalog).               |
| 📚 **Storybook reference**     | Every component's states, controls, themes and API at [storybook.voltui.dev](https://storybook.voltui.dev). |
| 🛰️ **Zoneless & signal-first** | `input()` / `output()` / `model()` / `computed()`, `OnPush` everywhere.                                     |
| 🤖 **AI-ready**                | An MCP server for the facts, seven focused skills for the decisions, and a prompt reference.                |

---

## 🚀 Quick Start

### Package mode

On Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

On Angular 21.2 or a later 21 release:

```bash
npm install @voltui/components @angular/cdk@21
```

```css
/* styles.css */
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Keep the full `@import 'tailwindcss'`: it includes preflight, the reset Volt's components are styled
on. Importing only `tailwindcss/theme.css` + `utilities.css` leaves native buttons, links and form
controls with the browser's own font, padding and colours.

```ts
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltCard, VoltCardContent, VoltNativeButton } from '@voltui/components';

@Component({
  selector: 'app-example',
  imports: [RouterLink, VoltCard, VoltCardContent, VoltNativeButton],
  template: `
    <volt-card>
      <volt-card-content class="p-4">
        <a voltButton variant="outline" routerLink="/docs">Documentation</a>
      </volt-card-content>
    </volt-card>
  `,
})
export class ExampleComponent {}
```

### Copy-and-own mode

The application needs Tailwind CSS v4. Initialize a local UI folder, then add components and a theme:

```bash
# Scaffold ./src/app/ui
npx @voltui/cli init

# Add components (dependencies are copied automatically) and install the packages they import
npx @voltui/cli add button card dialog --install

# Copy the default theme into ./src/styles/volt
npx @voltui/cli theme add volt-sharp
```

The CLI never edits your stylesheet. Import the theme after Tailwind; without it the components have
no colours:

```css
/* src/styles.css */
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

Use the copied components from your app:

```ts
import { Component } from '@angular/core';
import { UiButton } from './ui/button';

@Component({
  selector: 'app-example',
  imports: [UiButton],
  template: `<ui-button type="submit">Save</ui-button>`,
})
export class ExampleComponent {}
```

<details>
<summary><b>🛠️ CLI behavior & flags</b></summary>

<br/>

- Copies from `packages/volt/src/lib` into `src/app/ui` by default.
- Transforms `Volt*` → `Ui*` and `volt-*` → `ui-*`.
- Detects and copies local component dependencies automatically.
- Reuses files identical to the Volt UI source and refuses to overwrite edited ones unless `--force` is passed; the whole request is validated before the first write.
- `--dry-run` previews files and the dependency check before writing.
- `--track` records hashes of what was copied in `<dir>/.volt-ui.json` (optional); `volt diff <component>`
  then compares your customised copy with the source in the CLI version you run — read-only, offline —
  and says whether you or the reference changed each file.
- `--path=<dir>` sets the destination (the v1 positional `[target-dir]` still works). Without it,
  components go to `src/app/ui` of the nearest `package.json`, even when run from a subfolder.
- `--install` installs only the packages the copied files import, with the ranges Volt UI was tested
  with, once, in the right package of a pnpm/npm/Yarn/Bun workspace. Compatible versions you have
  are kept; Angular is never upgraded; an incompatible version stops the command before it writes.

```bash
npx @voltui/cli add button card --path=./src/app/shared/ui --dry-run
npx @voltui/cli add button card --path=./src/app/shared/ui --install
npx @voltui/cli@<version> diff button --path=./src/app/shared/ui
```

Without `--install`, `volt add` prints the exact command for what is missing, e.g. for Card alone:

```bash
npm install clsx@^2.0.0 tailwind-merge@^3.0.0
```

Full reference: [CLI.md](./CLI.md).

</details>

---

## 🎨 Theme System

Themes are CSS custom properties mapped into Tailwind v4 via `@theme inline`. Components use **semantic utilities** (`bg-primary`, `text-foreground`, `rounded-md`, `shadow-sm`) instead of hard-coded `var()` utilities — so a preset swap restyles everything.

<table>
<tr>
<td valign="top" width="50%">

**🌈 Color presets**

- `volt`
- `ember`
- `sage`
- `dusk`
- `glacier`

</td>
<td valign="top" width="50%">

**🖌️ Style presets**

- `sharp`
- `soft`
- `brutal`
- `ghost`
- `retro`

</td>
</tr>
</table>

> 🎛️ Mix and match live in the **[Theme Builder →](https://voltui.dev/create-theme)** — generate a
> contrast-checked palette in one click, or import one from
> [Palette Crafter](https://palette-crafter.andersseen.dev).

Custom themes must preserve WCAG contrast in both appearances: text and its background need at least
4.5:1, while control boundaries and focus/active rings need at least 3:1 against each adjacent
surface. Volt maps the active accent surface to `--muted` and its text to `--foreground`; check
`--foreground` on `--muted` and `--ring` on `--muted` as well as your usual background pairs. Volt's
`pnpm check:contrast` audits the built-in presets; consumer-defined palettes need their own checks.

---

## 🧩 Component Catalog

**44 components** across every common surface, each with a page in the
[gallery](https://voltui.dev/docs/components) and labeled `stable` or `beta` in
**[COMPONENT_STATUS.md](./COMPONENT_STATUS.md)**. The CLI also installs `theme`, the provider they are
styled by.

<sub>1.0 shipped 42 components, the Answer to the Ultimate Question of Life, the Universe, and
Everything. 1.1 added <code>alert</code> and <code>spinner</code>, which ruined the joke exactly as
promised. We have made peace with that.</sub>

<details open>
<summary><b>Browse all components</b></summary>

<br/>

| Category             | Components                                                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Forms & inputs**   | `input` · `textarea` · `checkbox` · `radio` · `select` · `combobox` · `listbox` · `switch` · `slider` · `toggle` · `toggle-group` · `input-otp` · `form-field` · `autofill` · `file-upload` · `date-picker` · `search` |
| **Actions**          | `button` (+ `voltButton` on `<button>` / `<a>`) · `toolbar`                                                                                                                                                            |
| **Feedback**         | `alert` · `spinner` · `empty-state` · `badge` · `toast`                                                                                                                                                                |
| **Overlays**         | `dialog` · `drawer` · `popover` · `tooltip` · `dropdown-menu`                                                                                                                                                          |
| **Navigation**       | `navigation-menu` · `breadcrumbs` · `pagination` · `tabs` · `accordion`                                                                                                                                                |
| **Data display**     | `table` · `avatar` · `card` · `meter` · `progress` · `skeleton` · `separator`                                                                                                                                          |
| **Layout & utility** | `resizable` · `sidebar` · `theme`                                                                                                                                                                                      |

</details>

---

## 📦 Package Mode in Detail

`@voltui/components` is a first-class way to use Volt: import the same `Volt*` components the CLI
copies, and get fixes and features through normal semver updates.

On Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

On Angular 21.2 or a later 21 release:

```bash
npm install @voltui/components @angular/cdk@21
```

Import themes once — that single line is all Tailwind v4 needs:

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

The theme CSS self-registers the compiled component bundle as a `@source`, so every utility class the components use is generated automatically. It also aligns Tailwind's `dark:` variant with the `.dark` class Volt toggles.

Five palettes, five styles, light and dark, and an independent density. Set them app-wide with
`provideVoltTheme({ color, style, dark, density })`, or on one container with
`<section [voltTheme]="{ color: 'ember', style: 'soft' }">`; import `@voltui/components/themes/all.css`
to have them all available. [`docs/theme-contract.md`](https://github.com/Andersseen/volt-ui/blob/main/docs/theme-contract.md)
lists every token and what reads it.

Customize with `class` — on every component it is merged with `cn()` (tailwind-merge) over the
defaults and applied to the element that paints, so `<volt-card-content class="p-3">` replaces the
default padding and `<volt-input class="w-24">` sizes the native input.

Provide a theme at bootstrap:

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideVoltTheme } from '@voltui/components';
import { App } from './app/app';

bootstrapApplication(App, {
  providers: [provideVoltTheme({ color: 'volt', style: 'sharp', dark: false })],
});
```

---

### Server search, router links, native HTML

- **Searching a server:** `<volt-combobox filterMode="manual" [items]="results()" [loading]="loading()" (queryChange)="search($event)" />`.
  Your code fetches (and makes the latest response win); the combobox renders what you give it.
  The default `filterMode="local"` narrows a list you already have.
- **Angular Router breadcrumbs:** `<a voltBreadcrumbLink routerLink="/admin">Admin</a>`.
- **Use Volt when it adds reusable styling or behaviour; use native HTML when the browser already
  gives you the right primitive** — `<details>`, `<input type="file">`, or `<select voltNativeSelect>`
  for a plain dropdown.

## 🤖 AI Tools for Consumers

**The MCP server tells an assistant what Volt contains; the skills teach it when and how to use it.**
Exact selectors, inputs and status always come from the server, never from a copy in a skill.

| Tool                    | What it is                                                                                                                                                                | Install                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 🛰️ **MCP server**       | `list_components`, `find_components` (by intent), `get_component`, `get_usage_example` (`mode: package \| copy`, `backend: ng-primitives \| quartz`), `get_theme_info`, … | [`/api/mcp`](https://voltui.dev/api/mcp)   |
| 🧠 **Skills**           | Seven single-responsibility playbooks: adoption, component selection, forms, overlays, styling, distribution, plus a router                                               | `npx @voltui/agent claude`                 |
| 📋 **Prompt reference** | Single file to paste into any LLM chat with no MCP                                                                                                                        | [`VOLT_UI_PROMPT.md`](./VOLT_UI_PROMPT.md) |

`npx @voltui/agent` supports Claude Code, Codex, OpenCode, Cursor, Windsurf, Gemini CLI and GitHub
Copilot: agents that load skills get all of them, the others a short rules block with the same
digests. See [`cli/agent`](./cli/agent/README.md).

---

## 📈 Stability & Roadmap

Current status: **stable. The public API is locked; every `1.x` release only adds to it.** The current version is on [npm](https://www.npmjs.com/package/@voltui/components) and in [`CHANGELOG.md`](./CHANGELOG.md).

Component inputs, outputs, and selectors follow semantic versioning as of `1.0.0`:
breaking changes only happen in a major version bump, new features land in minors, and
fixes land in patches. If you're upgrading from a `0.x` release, see
**[MIGRATION.md](./MIGRATION.md)** for the full 0.x → 1.0 upgrade guide (the three
aliases it documents as removed in 1.0.0 are gone as of this release) and
**[specs/api-freeze-0.9.md](./specs/api-freeze-0.9.md)** for the frozen pre-1.0 API
reference this release shipped against.

- **Stable** — recommended for production use.
- **Beta** — usable; may still gain forms / keyboard / a11y / edge-case coverage before
  moving to stable, but its public API won't change outside a major bump.
- **Experimental** — may change in a minor. No component carries it; the **Quartz Headless backend**
  (`@voltui/components/quartz`, `--base=quartz`) does. It is opt-in, and the components it runs keep
  the API and status above. See [docs/headless-backends.md](./docs/headless-backends.md).

All components remain available through the package and CLI; the status label
communicates **confidence, not availability**. See
**[docs/versioning](https://voltui.dev/docs/versioning)** for the full
semver promise and support policy.

Full status table: **[COMPONENT_STATUS.md](./COMPONENT_STATUS.md)**.

### Accessibility

Keyboard, focus and ARIA behaviour comes from [ng-primitives](https://ng-primitives.dev) by default.

- **Tested in CI:** roles, names and states in unit tests; keyboard paths and focus in Chromium, Firefox and
  WebKit; axe (WCAG 2.2 A and AA rules) on every component's page, light and dark, in Chromium; text
  contrast of the built-in presets (`pnpm check:contrast`).
- **Not tested yet:** screen readers. No VoiceOver, NVDA or TalkBack session has been run; the
  [checklist](./docs/quality/manual-a11y-checklist.md) lists what is open. Volt UI claims no WCAG
  conformance level.

### Compatibility policy

The `1.x` line supports Angular `^21.2 || ^22`, on the Node versions that Angular major supports (Angular 21: `^20.19 || ^22.12 || >=24`; Angular 22: `^22.22.3 || ^24.15 || >=26`). The CLI needs Node 20.19 or newer (`engines`; the packed CLI is exercised on Node 20.19, 22 and 24), so it never asks for more than your Angular version does. Developing this repository needs Node `^22.22.3 || ^24.15 || >=26` (the root `engines`: the range Angular 22, Vitest and jsdom share). Tested combinations are listed in [specs/archive/v2/03-consumer-contract.md](specs/archive/v2/03-consumer-contract.md). A range is only widened after
the **packed** package has been installed into an isolated Angular project of that major, compiled
with its own `ng build` and exercised in a browser (`pnpm check:angular-compat <major>`); a green
build in this repository is never taken as proof. `@angular/cdk` and `@angular/router` are peers —
install the CDK at the same major as `@angular/core`. Each supported Angular major is documented
with migration or release notes before it is dropped.

Coverage is a safety floor, not the quality metric: a component is verified when its public
behavior is observed through the DOM and, where it matters, in a real browser. See
[`specs/TESTING.md`](./specs/TESTING.md) and the generated
[behavioral-contract map](./specs/behavioral-contracts.md).

---

## 🛠️ Development

```bash
pnpm install        # install dependencies
pnpm dev            # docs app (AnalogJS + Vite)
pnpm storybook      # component reference (Storybook) on http://localhost:6006
pnpm typecheck      # type check
pnpm lint           # lint
pnpm test:run       # unit tests (Vitest)
pnpm build:lib      # build the Angular library
pnpm test:e2e:ci    # Playwright e2e (docs site)
pnpm test:e2e:contracts   # component contracts in Chromium, Firefox and WebKit
pnpm check:angular-compat 22   # packed tarball on Angular 21 or 22
pnpm check:dogfood  # voltui.dev must use Volt for what Volt provides
pnpm manifest       # regenerate the CLI manifest after component changes
```

CI and deployment run through a **single pipeline** (`.github/workflows/ci.yml`): every PR runs lint · typecheck · test · build · e2e, and a merge to `main` deploys the docs (and, once enabled, Storybook) to **Cloudflare Pages**.

See [CONTRIBUTING.md](./CONTRIBUTING.md) and [AGENTS.md](./AGENTS.md) for conventions.

---

<div align="center">

Built with ⚡ by [Andersseen](https://github.com/Andersseen) · [MIT License](./LICENSE)

**[🌐 voltui.dev](https://voltui.dev)**

<sub><a href="#-volt-ui">↑ Back to top</a></sub>

</div>

## Applications

This repository ships two sites from one Angular workspace: the documentation at [voltui.dev](https://voltui.dev) (`apps/web/`) and the copyable blocks, layouts and recipes at [recipes.voltui.dev](https://recipes.voltui.dev) (`apps/recipes/`). See [docs/recipes-app.md](docs/recipes-app.md).
