# @voltui/components

Angular UI atoms — buttons, inputs, cards, badges, alerts, overlays — built on signals, zoneless
change detection, Tailwind CSS v4 and ng-primitives. They stay out of the way of your product's own layout and design.

This package is one of Volt's two first-class workflows: import components from npm and receive
fixes through semver updates. Prefer owning the source? `npx @voltui/cli add button` copies the
same components into your project.

## Installation

```bash
npm install @voltui/components @angular/cdk
```

Angular 21.2+ and 22 are supported, and both are tested against the packed package (install, strict
AOT build, browser contracts). `@angular/cdk` (a peer of `ng-primitives`) and `@angular/router` must be
at the **same major as `@angular/core`**; npm picks the newest CDK on its own, which an older Angular
cannot run, so install it explicitly as above.

Import the theme CSS once in your global stylesheet:

```css
@import '@voltui/components/themes.css';
```

Add the theme provider during application bootstrap:

```typescript
import { provideVoltTheme } from '@voltui/components';

bootstrapApplication(AppComponent, {
  providers: [provideVoltTheme({ color: 'volt', style: 'sharp', dark: false })],
});
```

## Usage

```typescript
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  VoltCard,
  VoltCardContent,
  VoltInput,
  VoltNativeButton,
  VoltToastService,
} from '@voltui/components';

@Component({
  selector: 'app-example',
  imports: [RouterLink, VoltCard, VoltCardContent, VoltInput, VoltNativeButton],
  template: `
    <volt-card>
      <volt-card-content class="p-4 space-y-3">
        <volt-input size="sm" class="w-40" aria-label="Project name" />
        <button voltButton (click)="save()">Save</button>
        <a voltButton variant="outline" routerLink="/docs">Docs</a>
      </volt-card-content>
    </volt-card>
  `,
})
export class ExampleComponent {
  private readonly toast = inject(VoltToastService);

  save() {
    this.toast.success('Saved');
  }
}
```

`class` on any component is merged with `cn()` over the defaults and applied to the element that
paints it, so `<volt-card-content class="p-4">` replaces the default padding.

## Tailwind CSS v4

Volt UI ships critical layout styles inside the Angular components. Apps using Tailwind CSS v4 do
not need to scan `node_modules/@voltui/components` with `@source` for components to render
correctly.

Your app can still use Tailwind normally for its own templates:

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Import the whole of `tailwindcss`, not only `tailwindcss/theme.css` and `tailwindcss/utilities.css`.
The full import includes **preflight**, Tailwind's reset, and Volt's components are styled on top of
it: without it native elements keep the browser's defaults — a `<button>` keeps its system font and
padding, an `<a voltButton>` its underline and link colour, headings and lists their margins. The
button variants set their own background and border, but the rest of the reset is not repeated
component by component. If you must leave preflight out (for example inside a page that already has
another reset), add your own equivalent reset for `button`, `a`, `input`, `select` and `textarea`.

## Themes

Set a density with `provideVoltTheme({ density: 'compact' })`, or theme one container with
`<section [voltTheme]="{ color: 'ember', style: 'soft' }">` and `@voltui/components/themes/all.css`.
`themes/tokens.css` is the same contract without the body and scrollbar rules.

Available theme colors: `volt`, `ember`, `sage`, `dusk`, `glacier`.

Available styles: `sharp`, `soft`, `brutal`, `ghost`, `retro`.

```typescript
provideVoltTheme({ color: 'ember', style: 'soft', dark: true });
```

## Copy and own instead

The same components can be copied into your project as source with
[`@voltui/cli`](https://www.npmjs.com/package/@voltui/cli), which then needs no `@voltui/components`
at all: `npx @voltui/cli init`, then `npx @voltui/cli add button dialog`. Copied components are
yours to change; `npx @voltui/cli diff button` compares a copy with the source of the CLI you run,
read-only. Themes can be copied too (`volt theme add`), so the styles do not depend on this package
either. Use one theme source per application: the package's CSS or your copied files, not both.

## Headless backends

Volt's default components are built on [ng-primitives](https://ng-primitives.dev). An opt-in,
**experimental** second entry point, `@voltui/components/quartz`, implements the same selectors on
[Quartz Headless](https://github.com/Andersseen/quartz). Import one implementation per component, and
install Quartz only if you use that entry point:

```bash
npm install @quartz-headless/core @quartz-headless/primitives   # optional peers of this package
```

```typescript
import {
  VoltCheckbox,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
} from '@voltui/components/quartz';
```

<!-- package-backends:start — generated by scripts/generate-backend-support.mjs; do not edit -->

**45 component families.** The default entry, `@voltui/components`, has all of them on ng-primitives. The **experimental** entry `@voltui/components/quartz` covers 45 of the 45: 34 with their own Quartz Headless implementation and 11 that use no headless engine and are the same source in both entries. None is ng-primitives only.

- Quartz implementations: accordion, autofill, avatar, button, checkbox, combobox, date-picker, dialog, drawer, dropdown-menu, file-upload, form-field, input, input-otp, listbox, meter, navigation-menu, pagination, popover, progress, radio, range-slider, search, select, sidebar, slider, switch, tabs, textarea, toast, toggle, toggle-group, toolbar, tooltip.
- Shared (no headless engine): alert, badge, breadcrumbs, card, empty-state, resizable, separator, skeleton, spinner, table, theme.

| Backend                               | Entry point                 | Angular, strict install                                                                                                                                             |
| ------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ng-primitives (default)               | `@voltui/components`        | 21.2+ and 22                                                                                                                                                        |
| Quartz Headless 0.16.0 (experimental) | `@voltui/components/quartz` | 21.2+ (Angular 22: Quartz declares `@angular/core` `^21.0.0`, so a strict install fails; Volt tests it with `--legacy-peer-deps`, which is not a supported install) |

Covering a family is not identical behaviour. 41 API differences are recorded in 18 families (24 intentional, 17 upstream-limitation): accordion, autofill, combobox, date-picker, dialog, drawer, dropdown-menu, listbox, navigation-menu, popover, radio, range-slider, search, select, slider, toast, toolbar, tooltip. Each one, with its reason, is in [docs/headless-backends.md](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md#audited-api-differences).

<!-- package-backends:end -->

Colour and style presets are independent of the backend, and the two entry points never load each
other's engine. ng-primitives stays the default.

## Links

- Documentation: https://voltui.dev
- Package: https://www.npmjs.com/package/@voltui/components
