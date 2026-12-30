---
title: Copying a recipe
description: Install what a block, layout or pattern needs, copy its source as the npm package or as CLI-copied components, and check it compiles in your project.
group: Start here
order: 2
---

Each page ends with the **source** panel. Above the code, choose how your project uses Volt UI; the code, the copy button and the install commands all follow that choice.

| Mode            | Imports Volt from                 | Names             | Install                                                                           |
| --------------- | --------------------------------- | ----------------- | --------------------------------------------------------------------------------- |
| **npm package** | `@voltui/components`              | `Volt*`, `volt-*` | `pnpm add @voltui/components @angular/cdk@<your Angular major>` + listed packages |
| **CLI copy**    | `../ui/<component>` (your copies) | `Ui*`, `ui-*`     | `npx @voltui/cli add …` + listed packages                                         |

The choice is kept while you move between pages. Both versions of every entry are compiled in CI, in a clean project, against the packages a consumer installs.

## First time with Volt UI?

A new Angular application has neither Tailwind CSS v4 nor a Volt theme. Without them a block compiles and renders unstyled. This is the whole path for one block, from an empty project; the rest of the guide explains each part.

Set up Tailwind CSS once, from the project root:

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

:::code .postcssrc.json

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

Add the block and load a theme after Tailwind:

:::tabs Distribution mode

:::tab npm package

```bash
npx @voltui/cli composition add blocks/hero --mode=package --install
```

:::code src/styles.css

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

:::tab CLI copy

```bash
npx @voltui/cli composition add blocks/hero --mode=copy --install
npx @voltui/cli theme add volt-sharp
```

:::code src/styles.css

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

:::

Show it. Every file you add tells you its class and its selector:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { HeroSpotlight } from './hero-spotlight/hero-spotlight';

@Component({
  selector: 'app-root',
  imports: [HeroSpotlight],
  template: `<app-hero-spotlight />`,
})
export class App {}
```

Run `ng serve`: the hero looks like its preview. You do not need a `@source` line: the package theme registers its own classes, and Tailwind already reads the files under `src/`.

## Adding several blocks

A new Angular project warns when the first download passes 500 kB, before compression (`bundle initial exceeded maximum budget`), and fails the build at 1 MB. Two or three blocks on one page can reach the warning: it does not mean that something is broken. Load the blocks below the first screen when they come into view, and their code stops counting:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { HeroSpotlight } from './hero-spotlight/hero-spotlight';
import { PricingTiers } from './pricing-tiers/pricing-tiers';

@Component({
  selector: 'app-root',
  imports: [HeroSpotlight, PricingTiers],
  template: `
    <app-hero-spotlight />
    @defer (on viewport) {
      <app-pricing-tiers />
    } @placeholder {
      <div class="min-h-screen"></div>
    }
  `,
})
export class App {}
```

If your page needs more than that from the start, raise `budgets` in `angular.json` to a size you accept.

## 1. Install what it needs

Run the commands shown under the source. They are read from the source itself, so they cannot go out of date:

- **npm package**: `@voltui/components` and any other package the entry imports (most use `lumen-icons` for icons).
- **CLI copy**: `npx @voltui/cli add` with every Volt component the entry imports. The CLI copies their own dependencies too and lists the npm packages they need (add `--install` to install them). Then the other packages the entry imports.

## 2. Copy the files

Use the **Copy** button. Keep the file name, and copy any supporting file shown under it (for example `contact-map.data.ts`) into the same folder.

- **npm package**: save it where your project keeps features, for example `src/app/pricing-tiers/pricing-tiers.ts`.
- **CLI copy**: save it in `src/app/<folder>/`. Its imports point to `../ui/<component>`, which is `src/app/ui/`, where `volt add` writes by default. If your components live elsewhere, change those import paths.

## 3. Use it

```ts
import { Component } from '@angular/core';
import { PricingTiers } from './pricing-tiers/pricing-tiers';

@Component({
  imports: [PricingTiers],
  template: `<app-pricing-tiers />`,
})
export class PricingPage {}
```

## 4. Theme it

Entries use theme tokens only (`bg-primary`, `rounded-md`), so your Volt theme and dark mode apply. Nothing is branded.

> [!NOTE]
> Patterns contain a `fake*` function (`fakeSave`, `fakeSearch`, `fakeFetch`) that stands in for your service. Replace it; see [Workflow patterns](/docs/workflow-patterns).
