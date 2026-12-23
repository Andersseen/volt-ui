---
title: 'Introduction'
description: 'Volt UI is a collection of reusable, accessible Angular components inspired by shadcn/ui. Install the package, or copy the source into your project and make it your own.'
group: 'Getting Started'
order: 1
---

> [!TIP]
> New to Volt UI? The [Quickstart](/docs/quickstart) renders one Button in a few commands, by CLI copy or npm package. This page explains the options behind it.

::demo[availability-quartz]

<!-- backend-coverage:start -->

The components are built on [ng-primitives](https://ng-primitives.dev). A second, **experimental** entry point, `@voltui/components/quartz`, has a Quartz Headless version of 45 of the 45 component families: 34 with their own implementation and 11 that need no headless engine and share one source. Coverage is not identical behaviour: [the recorded differences](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) list the inputs and names Quartz lacks. Quartz Headless 0.20.0 installs on Angular 21.2+ and 22 with npm's normal peer resolution.

<!-- backend-coverage:end -->

## Installation Options

There are three ways to use Volt UI components in your project:

### Option 1: npm package

Install the library directly from npm and import components in your project.

On Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

On Angular 21.2 or a later 21 release:

```bash
npm install @voltui/components @angular/cdk@21
```

Keep `@angular/cdk` at your application's Angular major: npm would otherwise pick the newest one, which an older Angular cannot install.

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Then import: `from '@voltui/components'`.

### Option 2: CLI (shadcn-style)

Copy component source files into your project with ui-* prefix. Full customization.

```bash
npx @voltui/cli init
npx @voltui/cli add button card input --install
npx @voltui/cli theme add volt-sharp
```

Use `--dry-run` to preview files and `--force` to overwrite edited components. To see what a newer
release changes in a component you customised, run that release's `volt diff <component>`: it is
read-only, and copies added with `--track` also say whether you or Volt changed each file.

::demo[availability-cli]

### Option 3: Copy & Paste

Browse component demos and copy the source code directly. Full control over the implementation. [Browse Components](/docs/components)

## Naming Conventions

Volt UI uses different prefixes for library source and CLI-generated output.

| Context        | Selector               | Class name | Import path            |
| -------------- | ---------------------- | ---------- | ---------------------- |
| Library source | `volt-*` / `[voltXxx]` | `VoltXxx`  | `'@voltui/components'` |
| CLI output     | `ui-*` / `[uiXxx]`     | `UiXxx`    | `'./ui/<component>'`   |

## Prerequisites

Before using Volt UI components, ensure you have the following dependencies installed:

### npm package

Runtime dependencies are included automatically. Import the theme CSS once in your global stylesheet.

On Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

On Angular 21.2 or a later 21 release:

```bash
npm install @voltui/components @angular/cdk@21
```

### CLI / Copy & Paste — runtime deps

```bash
npm install ng-primitives @angular/cdk@22 class-variance-authority clsx tailwind-merge
```

On Angular 21 use `@angular/cdk@21`. `volt add <component> --install` works the versions out for you.

Copied components carry no CSS. Copy the theme as files you own with `volt theme add` (CLI 1.5.0+), so a copy-only application does not depend on `@voltui/components`, and import it after Tailwind:

```bash
npx @voltui/cli theme add volt-sharp
```

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

Or install `@voltui/components` for its stylesheet only and import the two lines shown under Tailwind CSS v4 below.

### Tailwind CSS v4

Volt components ship critical layout CSS, so npm consumers do not need an `@source` directive for `node_modules`.

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

Then create `.postcssrc.json` with the PostCSS plugin, and import Tailwind **before** the theme in your global stylesheet (`src/styles.css`). Without both, Tailwind generates nothing: the components lose their spacing and layout utilities, and so does any composition you copy.

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

## Theme System

Volt UI provides semantic Tailwind tokens via CSS custom properties. Configure the theme in your app config.

```ts
// app.config.ts — passed to bootstrapApplication(App, appConfig) in main.ts
import { ApplicationConfig } from '@angular/core';
import { provideVoltTheme } from '@voltui/components';

export const appConfig: ApplicationConfig = {
  providers: [
    provideVoltTheme({
      color: 'volt', // volt | ember | sage | dusk | glacier
      style: 'sharp', // sharp | soft | brutal | ghost | retro
      dark: false,
    }),
  ],
};
```

Add `density: 'compact' | 'comfortable' | 'spacious'` to set the spacing scale (from `@voltui/components` 1.4.1).

::demo[availability-theme-density]

## Project Structure

When using the CLI, components are added to your project's ui folder:

```text
src/app/
  ui/
    button/
      button.ts
      index.ts
    card/
      card.ts
      index.ts
    ...
```

## Usage

After adding a component, import and use it in your Angular components:

```ts
// Fragment: copy mode, after `volt add button` (your copied ./ui/button).
import { Component } from '@angular/core';
import { UiButton } from './ui/button';

@Component({
  selector: 'app-my-component',
  imports: [UiButton],
  template: '<ui-button variant="solid">Click me</ui-button>',
})
export class MyComponent {}
```

## Overlay Components

Dialog, drawer, popover, tooltip, and dropdown-menu use an attribute-directive trigger that references an `<ng-template>` containing the overlay content.

```html
<button [uiDialog]="dialogTpl">Open Dialog</button>

<ng-template #dialogTpl let-close="close">
  <div uiDialogOverlay></div>
  <div uiDialogContent>
    <h2 uiDialogTitle>Confirm</h2>
    <p uiDialogDescription>Are you sure?</p>
    <ui-button (click)="close()">Confirm</ui-button>
  </div>
</ng-template>
```

## Component Catalog

Components marked **stable** have a settled API, tests that assert their own behavior, and documented usage. **Beta** marks recent additions whose API may still change in a minor release. The full policy is in [Versioning & stability](/docs/versioning).

::demo[component-catalog]

## AI Tools for Consumers

Volt UI ships with three complementary ways to give AI assistants full context about its components, selectors, and conventions.

- [Agent Skills](/docs/ai-skill) — Focused playbooks for Claude Code, Codex and OpenCode: when to use Volt, which component fits, how to compose it.
- [MCP Server](/docs/ai-mcp) — Hosted MCP tools for listing components, getting examples, and generating CLI commands.
- [Prompt Reference](/docs/ai-prompt) — A single-file prompt to paste into any LLM chat for correct selectors and examples.

## Next Steps

- [Quickstart](/docs/quickstart) — Render your first component, step by step.
- [Themes](/docs/themes) — Learn how to customize colors, typography, and dark mode.
- [Components](/docs/components) — Explore all available components with examples and source code.
- [AI Integration](/docs/mcp) — Configure the MCP server and IDE snippets for Claude, Cursor, Copilot, and more.
