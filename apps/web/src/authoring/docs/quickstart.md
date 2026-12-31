---
title: 'Quickstart'
description: 'Render your first Volt UI Button in an Angular application: the requirements, the commands, the global styles and the component, for the npm package or a CLI copy.'
group: 'Getting Started'
order: 2
---

This page takes an Angular application to one styled Button. Choose how the code reaches your project. Both ways give you the same component and the same default theme:

- **Install the package** (recommended). Import components from `@voltui/components` and receive fixes with each release.
- **Copy with the CLI**. The source lands in `src/app/ui` and the theme CSS in `src/styles/volt`. You own every line, and the application does not depend on `@voltui/components`.

Every command below uses the default headless backend, **ng-primitives**. The experimental Quartz Headless backend is described [at the end of this page](#headless-backend).

## Requirements

| What         | Version                                                              |
| ------------ | -------------------------------------------------------------------- |
| Angular      | 21.2 or later, or 22, with standalone components                     |
| Tailwind CSS | v4, through PostCSS (no `tailwind.config.js`)                        |
| Backend      | ng-primitives (default). Quartz Headless is experimental and opt-in. |

If the application does not use Tailwind CSS v4 yet, install it and create `.postcssrc.json` at the project root:

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

:::code .postcssrc.json

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

## Install and render a Button

:::tabs Distribution mode

:::tab Install the package

Install the package and the Angular CDK, a required peer that a new Angular application does not have yet. The other runtime packages come with `@voltui/components`:

On Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

On Angular 21.2 or a later 21 release:

```bash
npm install @voltui/components @angular/cdk@21
```

Keep `@angular/cdk` at your application's Angular major: npm would otherwise pick the newest one, which an older Angular cannot install.

Import the theme once, after Tailwind:

:::code src/styles.css

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Then import Button from the package. Its selector is `volt-button` and its class `VoltButton`:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { VoltButton } from '@voltui/components';

@Component({
  selector: 'app-root',
  imports: [VoltButton],
  template: `<volt-button>Save changes</volt-button>`,
})
export class App {}
```

:::tab Copy with the CLI

Run the three commands from the project root:

```bash
npx @voltui/cli init
npx @voltui/cli add button --install
npx @voltui/cli theme add volt-sharp
```

`init` creates `src/app/ui`. `add button --install` copies Button and the files it needs, then installs its runtime packages: `ng-primitives`, `class-variance-authority`, `clsx` and `tailwind-merge`. `theme add` copies the default theme (the `volt` palette, the `sharp` style) into `src/styles/volt`. The CLI never edits your stylesheet, so import the theme yourself, after Tailwind:

:::code src/styles.css

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

Then import the copied Button. Its selector is `ui-button` and its class `UiButton`:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { UiButton } from './ui/button';

@Component({
  selector: 'app-root',
  imports: [UiButton],
  template: `<ui-button>Save changes</ui-button>`,
})
export class App {}
```

:::

## Expected result

Run `ng serve`. The button renders with the default theme, exactly like this:

::demo[quickstart-button]

If it shows as plain text with no padding or colour, Tailwind is not processing the stylesheet. Check that `.postcssrc.json` exists and that `@import 'tailwindcss'` comes before the theme.

## A workflow that ends in editable Angular, not vendor lock-in

The CLI resolves component dependencies, writes readable files, and keeps selectors consistent with the source-first workflow.

### Add components with one command

The CLI resolves the dependencies between components and writes readable files into `src/app/ui`. `volt theme add` copies the theme CSS too, so a copy-only app never depends on the package.

```bash
$ npx @voltui/cli init
$ npx @voltui/cli add dialog form-field theme
$ npx @voltui/cli theme add ember-soft

✓ dialog       src/app/ui/dialog
✓ form-field   src/app/ui/form-field
✓ theme        src/app/ui/theme
✓ button       src/app/ui/button   (dependency)
✓ ember-soft   src/styles/volt     (theme CSS)
```

### Use them like Angular code you wrote

Standalone components, signal inputs and OnPush everywhere. Import them from `./ui` and they behave like the rest of your app.

:::code settings.page.html

```html
<!-- imports: [UiFormField, UiLabel, UiInput, UiButton] -->
<ui-form-field>
  <ui-label>Workspace</ui-label>
  <ui-input [(value)]="name" />
</ui-form-field>

<ui-button (click)="save()">Save</ui-button>
```

### Behavior built in

ng-primitives handles focus, keyboard navigation, overlays, and ARIA contracts while Volt UI handles product-ready styling.

```text
# ui-select. Keys: ↑ ↓ Enter Esc
- combobox "City" [expanded]
- listbox:
  - option "Kyiv"
  - option "Madrid" [selected]
  - option "Valencia" [disabled]
```

### Set the brand once, at bootstrap

`provideVoltTheme()` from your copied `./ui/theme` sets the palette, the shape and dark mode on the server and in the browser, so the first paint is already on brand.

:::code app.config.ts

```ts
// styles.css: @import './styles/volt/presets/ember-soft.css';
import { ApplicationConfig } from '@angular/core';
import { provideVoltTheme } from './ui/theme';

export const appConfig: ApplicationConfig = {
  providers: [provideVoltTheme({ color: 'ember', style: 'soft', dark: false })],
};
```

### Change any line. There is nothing to eject

Variants live in a CVA file next to each component, and classes merge through `cn()`. Add a size, rename an input, delete what you don't need.

:::code ui/button/variants.ts

```ts
export const buttonVariants = cva('inline-flex items-center', {
  variants: {
    size: {
      sm: 'h-8 px-3 text-sm',
      md: 'h-10 px-4',
      xl: 'h-14 px-8 text-lg', // yours now
    },
  },
});
```

### Let your agent write it the Volt way

`npx @voltui/agent` installs the MCP server, a skill and editor rules, so Claude Code, Cursor or Copilot reach for the right selector the first time.

```bash
$ npx @voltui/agent claude

Claude Code
  created   .mcp.json
  created   .claude/skills/volt-ui/SKILL.md
  → Restart Claude Code for the MCP server and skill to load.
```

## Headless backend

The backend changes what runs underneath, not how Volt looks or what it promises. Pick it independently of how the code reaches your project.

- **ng-primitives** (default). All 44 components, on Angular 21.2+, 22.
- **Quartz Headless** (experimental). 44 of 44 components: 34 with a Quartz implementation and 10 that use no engine at all. Installs cleanly on Angular 21.2+, 22.

Both backends carry the same classes and read the same design tokens, so a theme looks the same on either. Where an engine's API genuinely differs, the component's page says so next to the API it affects. Component pages run their live demos on the backend you pick in their Headless backend menu.

ng-primitives is the default backend and covers every component on Angular 21.2+ and 22. Quartz Headless is **experimental**. To try it, add `--base=quartz` to `volt init` and `volt add`, or install `@quartz-headless/core` and `@quartz-headless/primitives` next to the package and import from `@voltui/components/quartz`. Quartz Headless supports the same Angular versions. [The recorded differences](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) list what it does not have yet.

## Next steps

- [Browse the components](/docs/components): a live preview, the API and the source of every component.
- [Themes](/docs/themes): five palettes, five styles and dark mode. `provideVoltTheme()` sets them at bootstrap.
- [Theme Studio](/create-theme): build your own palette and export it.
- [Versioning & stability](/docs/versioning): what Stable, Beta and Experimental promise.
- [Volt UI Recipes](https://recipes.voltui.dev): whole sections, layouts and starters built from these components.
- [AI integration](/docs/mcp): give your coding agent the catalog through MCP.
