# Volt UI — AI Prompt Reference

Use this prompt when you want an AI assistant to write, review, or refactor Angular code that uses **Volt UI**, an Angular component library inspired by shadcn/ui.

---

## Context

You are working in an Angular application that consumes **Volt UI** components.

- Components are **standalone**, use **OnPush** and **signals**, and work zoneless.
- Styling is **Tailwind CSS v4** with semantic tokens such as `bg-primary`, `text-foreground`, `rounded-md`, `shadow-sm`.
- Behaviour and accessibility come from a **headless backend** that you pick: **ng-primitives** (default) or **Quartz Headless** (opt-in, experimental). Selectors, inputs and styling are the same on both.
- Volt provides UI **atoms** (buttons, inputs, cards, overlays…). The application keeps its own layouts, icons, motion, state and domain components.
- The supported Angular range is the package's peer dependency; check the project's `package.json`.

## Before writing code: detect two things

The two choices are independent. Read the project; if it has not chosen yet, ask.

| Choice       | Options                                                                 | How to detect it                                                                                                                                            |
| ------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Distribution | **package** (`@voltui/components`) or **copy-and-own** (`@voltui/cli`)  | `@voltui/components` imports → package. A `src/app/ui/` folder imported as `./ui/<component>` → copy.                                                       |
| Backend      | **ng-primitives** (default) or **Quartz** (`@voltui/components/quartz`) | `volt.json` with `"base": "quartz"`, imports from `@voltui/components/quartz`, or `@quartz-headless/*` in `package.json` → Quartz. Otherwise ng-primitives. |

## Naming conventions

| Distribution | Selector               | Class name | Import path                                                    |
| ------------ | ---------------------- | ---------- | -------------------------------------------------------------- |
| package      | `volt-*` / `[voltXxx]` | `VoltXxx`  | `'@voltui/components'` (Quartz: `'@voltui/components/quartz'`) |
| copy-and-own | `ui-*` / `[uiXxx]`     | `UiXxx`    | `'./ui/<component>'` (the same path on both backends)          |

**The examples below use package names.** In a copy-and-own project rename `volt-` → `ui-`, `voltXxx` → `uiXxx`, `VoltXxx` → `UiXxx` and import from `./ui/<component>`. `provideVoltTheme` and `applyVoltTheme` keep their names. Never mix the two sets.

---

## Install: package

```bash
npm install @voltui/components @angular/cdk@<your Angular major>
```

Name the CDK's major: npm would otherwise add the newest one, which an older Angular cannot install.

Install `@angular/cdk` at the same major as `@angular/core`.

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Keep the full `@import 'tailwindcss'`: it includes preflight, which the components are styled on. `theme.css` + `utilities.css` alone leave native buttons, links and inputs with browser defaults.

```ts
// Fragment: app.config.ts
import { provideVoltTheme } from '@voltui/components';

export const appConfig = {
  providers: [provideVoltTheme({ color: 'volt', style: 'sharp', dark: false })],
};
```

## Install: copy-and-own

```bash
npx @voltui/cli init
npx @voltui/cli add button card input
npx @voltui/cli add dialog --path=./src/app/shared/ui --dry-run
npx @voltui/cli add card --install
npx @voltui/cli add button --track
npx @voltui/cli diff button
npx @voltui/cli theme add volt-sharp
```

- `add` copies the source and the components it depends on. You own the files; edited ones are not overwritten without `--force`.
- `--install` installs only the npm packages the copied files import. Do not install a fixed list.
- `--track` records what was copied, so `diff` can tell your edits from upstream changes. `diff` is read-only.
- Copies carry no CSS. Either own it with `theme add` (CLI 1.5.0+), or install `@voltui/components` and use the two `@import` lines above.

## Choosing Quartz instead of ng-primitives

Nothing requires it: ng-primitives is the default and needs no flag. Quartz is the alternative engine, **experimental**: the component API is the same stable one, but the engine's recorded differences and peer range may change in a minor. It is available for every component family, composition and starter, with the same selectors, inputs, models, outputs, classes and themes.

| Distribution | What changes                                                                                                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| package      | `npm install @voltui/components @angular/cdk@<your Angular major> @quartz-headless/core @quartz-headless/primitives`, then import **every** Volt symbol from `@voltui/components/quartz`. |
| copy-and-own | `npx @voltui/cli init --base=quartz` records the choice in `volt.json`; `add`, `composition add` and `starter add` follow it (or take `--base=quartz` each time).                         |

```ts
// Fragment: same names, different entry point
import { VoltButton, VoltDialogService, provideVoltTheme } from '@voltui/components/quartz';
```

Rules:

- **One engine per application.** Do not import from both entry points: services such as `VoltDialogService` and the theme scope are separate instances.
- Low-level `inject*` / `provide*` / `Ngp*` helpers exist only on ng-primitives. In a dialog, read `inject(VoltDialogRef)`.
- Date picker: Quartz uses `*voltDatePickerRowRender` / `*voltDatePickerCellRender` instead of `*ngpDatePickerRowRender` / `*ngpDatePickerCellRender`.
- A few overlay inputs have no Quartz counterpart (overlay cooldown and template context, combobox `scrollToOption` / `allOptions`), and some accept fewer value types. A template that binds a missing input fails to compile; ask the MCP server with `backend: "quartz"`.
- Switching engines is a change of imports and packages (package) or a fresh copy (copy-and-own), never a rewrite of your templates beyond the points above.

---

## Theme system

Color presets: `volt`, `ember`, `sage`, `dusk`, `glacier`. Style presets: `sharp`, `soft`, `brutal`, `ghost`, `retro`. Density: `compact`, `comfortable`, `spacious`. Dark mode is a class on `<html>`. Themes are identical on both backends.

```ts
// Fragment: at bootstrap, then at runtime
provideVoltTheme({ color: 'ember', style: 'soft', density: 'compact' });
applyVoltTheme({ color: 'dusk', style: 'brutal', dark: true });
```

```html
<section [voltTheme]="{ color: 'sage', dark: true }">
  <volt-card>Scoped theme, including overlays declared here</volt-card>
</section>
```

A palette of your own (for example exported by Theme Studio, https://voltui.dev/create-theme) is a stylesheet imported **after** the themes, selected by a declared name:

```ts
// Fragment: custom palette
import { provideVoltTheme, voltCustomColor } from '@voltui/components';

export const acme = voltCustomColor('acme');
export const providers = [provideVoltTheme({ color: acme, style: 'soft' })];
```

Use semantic utilities (`bg-primary`, `border-border`), never `bg-[var(--primary)]` or hard-coded colours. Customise one instance with `class`: it is merged onto the element that paints (`<volt-input class="w-24" />`).

---

## Component catalog

Generated from the library source and `COMPONENT_STATUS.md` (`pnpm generate:agent-skills`). Every family exists on both backends. Selectors are the package ones.

<!-- volt:catalog:start -->

| Component       | Status | CLI name          | Selectors                                                                                                                                                                                                                                  |
| --------------- | ------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Button          | stable | `button`          | `<a voltButton>`, `<button voltButton>`, `<volt-button>`                                                                                                                                                                                   |
| Badge           | stable | `badge`           | `<volt-badge>`                                                                                                                                                                                                                             |
| Input           | stable | `input`           | `<volt-input>`                                                                                                                                                                                                                             |
| Search          | stable | `search`          | `<volt-search-clear>`, `<volt-search>`                                                                                                                                                                                                     |
| Autofill        | stable | `autofill`        | `[voltAutofill]`                                                                                                                                                                                                                           |
| Textarea        | stable | `textarea`        | `<volt-textarea>`                                                                                                                                                                                                                          |
| Card            | stable | `card`            | `<volt-card-content>`, `<volt-card-description>`, `<volt-card-footer>`, `<volt-card-header>`, `<volt-card-title>`, `<volt-card>`                                                                                                           |
| Checkbox        | stable | `checkbox`        | `<volt-checkbox>`                                                                                                                                                                                                                          |
| Radio           | stable | `radio`           | `<volt-radio-group>`, `<volt-radio-item>`                                                                                                                                                                                                  |
| Switch          | stable | `switch`          | `<volt-switch>`                                                                                                                                                                                                                            |
| Toggle          | stable | `toggle`          | `<volt-toggle>`                                                                                                                                                                                                                            |
| Form Field      | stable | `form-field`      | `<volt-error>`, `<volt-form-field>`, `<volt-hint>`, `<volt-label>`                                                                                                                                                                         |
| Tooltip         | stable | `tooltip`         | `<volt-tooltip-arrow>`, `<volt-tooltip-content>`, `[voltTooltip]`                                                                                                                                                                          |
| Avatar          | stable | `avatar`          | `<img voltAvatarImage>`, `<volt-avatar-fallback>`, `<volt-avatar>`                                                                                                                                                                         |
| Separator       | stable | `separator`       | `<volt-separator>`                                                                                                                                                                                                                         |
| Accordion       | stable | `accordion`       | `<volt-accordion-content>`, `<volt-accordion-item>`, `<volt-accordion-trigger>`, `<volt-accordion>`                                                                                                                                        |
| Tabs            | stable | `tabs`            | `<volt-tabs-content>`, `<volt-tabs-list>`, `<volt-tabs-trigger>`, `<volt-tabs>`                                                                                                                                                            |
| Select          | stable | `select`          | `<select voltNativeSelect>`, `<volt-select-content>`, `<volt-select-item>`, `<volt-select-label>`, `<volt-select-separator>`, `<volt-select>`                                                                                              |
| Navigation Menu | stable | `navigation-menu` | `<a voltNavigationMenuLink>`, `<volt-navigation-menu-content-item>`, `<volt-navigation-menu-content>`, `<volt-navigation-menu-item>`, `<volt-navigation-menu-list>`, `<volt-navigation-menu-trigger>`, `<volt-navigation-menu>`            |
| Dialog          | stable | `dialog`          | `<ng-template voltDialogRoot>`, `[voltDialogContent]`, `[voltDialogDescription]`, `[voltDialogOverlay]`, `[voltDialogTitle]`, `[voltDialog]`                                                                                               |
| Drawer          | stable | `drawer`          | `<volt-drawer-close>`, `[voltDrawerContent]`, `[voltDrawerDescription]`, `[voltDrawerOverlay]`, `[voltDrawerTitle]`, `[voltDrawer]`                                                                                                        |
| Popover         | stable | `popover`         | `<volt-popover-arrow>`, `<volt-popover-content>`, `[voltPopover]`                                                                                                                                                                          |
| Dropdown Menu   | stable | `dropdown-menu`   | `<volt-dropdown-menu-item>`, `<volt-dropdown-menu-label>`, `<volt-dropdown-menu-separator>`, `<volt-dropdown-menu-submenu-trigger>`, `<volt-dropdown-menu>`, `[voltDropdownMenu]`                                                          |
| Progress        | stable | `progress`        | `<volt-progress-label>`, `<volt-progress-value>`, `<volt-progress>`                                                                                                                                                                        |
| Slider          | stable | `slider`          | `<volt-slider>`                                                                                                                                                                                                                            |
| Range Slider    | stable | `range-slider`    | `<volt-range-slider>`                                                                                                                                                                                                                      |
| Breadcrumbs     | stable | `breadcrumbs`     | `<a voltBreadcrumbLink>`, `<volt-breadcrumb-ellipsis>`, `<volt-breadcrumb-item>`, `<volt-breadcrumb-link>`, `<volt-breadcrumb-list>`, `<volt-breadcrumb-page>`, `<volt-breadcrumb-separator>`, `<volt-breadcrumbs>`                        |
| Toggle Group    | stable | `toggle-group`    | `<volt-toggle-group-item>`, `<volt-toggle-group>`                                                                                                                                                                                          |
| Meter           | stable | `meter`           | `<volt-meter-indicator>`, `<volt-meter-label>`, `<volt-meter-track>`, `<volt-meter-value>`, `<volt-meter>`                                                                                                                                 |
| Pagination      | stable | `pagination`      | `<volt-pagination-button>`, `<volt-pagination-first>`, `<volt-pagination-last>`, `<volt-pagination-next>`, `<volt-pagination-previous>`, `<volt-pagination>`                                                                               |
| Toast           | stable | `toast`           | `<volt-toast-close>`, `<volt-toast-description>`, `<volt-toast-message>`, `<volt-toast-title>`, `<volt-toast>`                                                                                                                             |
| Input OTP       | stable | `input-otp`       | `<volt-input-otp-slot>`, `<volt-input-otp>`                                                                                                                                                                                                |
| File Upload     | stable | `file-upload`     | `<volt-file-dropzone>`, `[voltFileUpload]`                                                                                                                                                                                                 |
| Combobox        | stable | `combobox`        | `<input voltComboboxInput>`, `<volt-combobox-button>`, `<volt-combobox-dropdown>`, `<volt-combobox-option>`, `<volt-combobox>`                                                                                                             |
| Date Picker     | stable | `date-picker`     | `<volt-date-picker-cell>`, `<volt-date-picker-date-button>`, `<volt-date-picker-grid>`, `<volt-date-picker-label>`, `<volt-date-picker-next-month>`, `<volt-date-picker-previous-month>`, `<volt-date-picker>`, `<volt-date-range-picker>` |
| Listbox         | stable | `listbox`         | `<volt-listbox-header>`, `<volt-listbox-option>`, `<volt-listbox-section>`, `<volt-listbox>`, `[voltListboxTrigger]`                                                                                                                       |
| Toolbar         | stable | `toolbar`         | `<volt-toolbar>`, `[voltToolbarButton]`                                                                                                                                                                                                    |
| Skeleton        | stable | `skeleton`        | `<volt-skeleton>`                                                                                                                                                                                                                          |
| Table           | stable | `table`           | `<volt-table-body>`, `<volt-table-caption>`, `<volt-table-cell>`, `<volt-table-footer>`, `<volt-table-head>`, `<volt-table-header>`, `<volt-table-row>`, `<volt-table>`                                                                    |
| Resizable       | stable | `resizable`       | `<volt-resizable-handle>`, `<volt-resizable-panel>`, `<volt-resizable>`                                                                                                                                                                    |
| Alert           | stable | `alert`           | `<volt-alert-description>`, `<volt-alert-title>`, `<volt-alert>`                                                                                                                                                                           |
| Spinner         | stable | `spinner`         | `<volt-spinner>`                                                                                                                                                                                                                           |
| Empty State     | stable | `empty-state`     | `<volt-empty-state-description>`, `<volt-empty-state-title>`, `<volt-empty-state>`                                                                                                                                                         |
| Sidebar         | stable | `sidebar`         | `<volt-sidebar-content>`, `<volt-sidebar-footer>`, `<volt-sidebar-group>`, `<volt-sidebar-header>`, `<volt-sidebar-item>`, `<volt-sidebar>`                                                                                                |
| Theme           | stable | `theme`           | `[voltThemeInherit]`, `[voltTheme]`                                                                                                                                                                                                        |

<!-- volt:catalog:end -->

Services and helpers (not elements): `VoltToastService`, `provideVoltToast`, `VoltDialogService`, `VoltSidebarService`, `provideVoltTheme`, `applyVoltTheme`.

---

## Overlays

Dialog, drawer, popover, tooltip and dropdown menu are **template-based**: an attribute directive on a real `<button>` points to an `<ng-template>`. There is no `<volt-dialog>` element. Import each directive you use.

### Dialog

```html
<button voltButton [voltDialog]="dialogTpl">Open dialog</button>

<ng-template #dialogTpl let-close="close">
  <div voltDialogOverlay></div>
  <div voltDialogContent>
    <h2 voltDialogTitle>Confirm</h2>
    <p voltDialogDescription>Are you sure?</p>
    <button voltButton (click)="close()">Confirm</button>
  </div>
</ng-template>
```

Controlled by application state, and pinned while a request is pending:

```html
<ng-template
  voltDialogRoot
  role="alertdialog"
  [(open)]="deleting"
  [dismissible]="!pending"
  initialFocus="[data-cancel]"
  let-close="close"
>
  <div voltDialogOverlay></div>
  <div voltDialogContent>
    <h2 voltDialogTitle>Delete project?</h2>
    <p voltDialogDescription>This cannot be undone.</p>
    <button voltButton variant="outline" data-cancel (click)="close()">Cancel</button>
    <button voltButton variant="destructive" (click)="confirmDelete(close)">Delete</button>
  </div>
</ng-template>
```

`[dismissible]` is live: while `false`, Escape and overlay clicks do nothing; `close()` always works. To open from code, `inject(VoltDialogService).open<boolean>(tpl, { role: 'alertdialog' }).closed`.

### Drawer

```html
<button voltButton [voltDrawer]="drawerTpl">Open drawer</button>

<ng-template #drawerTpl let-close="close">
  <div voltDrawerOverlay></div>
  <div voltDrawerContent side="right">
    <h2 voltDrawerTitle>Filters</h2>
    <p voltDrawerDescription>Narrow the list.</p>
    <volt-drawer-close>×</volt-drawer-close>
  </div>
</ng-template>
```

### Popover, tooltip, dropdown menu

```html
<button voltButton variant="outline" [voltPopover]="popoverTpl">Details</button>
<ng-template #popoverTpl>
  <volt-popover-content>Popover content</volt-popover-content>
</ng-template>

<button voltButton variant="ghost" aria-label="Help" [voltTooltip]="tooltipTpl">?</button>
<ng-template #tooltipTpl>
  <volt-tooltip-content>Keyboard shortcuts</volt-tooltip-content>
</ng-template>

<button voltButton [voltDropdownMenu]="menuTpl">Account</button>
<ng-template #menuTpl>
  <volt-dropdown-menu>
    <volt-dropdown-menu-label>Signed in</volt-dropdown-menu-label>
    <volt-dropdown-menu-separator />
    <volt-dropdown-menu-item>Profile</volt-dropdown-menu-item>
    <volt-dropdown-menu-item>Log out</volt-dropdown-menu-item>
  </volt-dropdown-menu>
</ng-template>
```

---

## Forms

Volt form controls are `ControlValueAccessor`s: use `[formControl]`, `formControlName` or `[(ngModel)]`.

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  VoltCheckbox,
  VoltError,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
  VoltRadioGroup,
  VoltRadioItem,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltSwitch,
} from '@voltui/components';

@Component({
  selector: 'app-signup',
  imports: [
    ReactiveFormsModule,
    VoltCheckbox,
    VoltError,
    VoltFormField,
    VoltHint,
    VoltInput,
    VoltLabel,
    VoltRadioGroup,
    VoltRadioItem,
    VoltSelect,
    VoltSelectContent,
    VoltSelectItem,
    VoltSwitch,
  ],
  template: `
    <volt-form-field>
      <volt-label>Email</volt-label>
      <volt-input type="email" [formControl]="email" />
      <volt-hint>Used for account updates only.</volt-hint>
      @if (email.touched && email.invalid) {
        <volt-error>Enter your email.</volt-error>
      }
    </volt-form-field>

    <volt-select placeholder="Country" [formControl]="country">
      <volt-select-content>
        <volt-select-item value="es">Spain</volt-select-item>
        <volt-select-item value="ua">Ukraine</volt-select-item>
      </volt-select-content>
    </volt-select>

    <volt-radio-group [formControl]="plan">
      <volt-radio-item value="basic">Basic</volt-radio-item>
      <volt-radio-item value="pro">Pro</volt-radio-item>
    </volt-radio-group>

    <volt-switch [formControl]="updates">Product updates</volt-switch>
    <volt-checkbox [formControl]="accepted">Accept the terms</volt-checkbox>
  `,
})
export class Signup {
  readonly email = new FormControl('', { nonNullable: true });
  readonly country = new FormControl('es', { nonNullable: true });
  readonly plan = new FormControl('basic', { nonNullable: true });
  readonly updates = new FormControl(false, { nonNullable: true });
  readonly accepted = new FormControl(false, { nonNullable: true });
}
```

### Search, long lists and other controls

A list you already have uses the default local filter. A server search uses `filterMode="manual"`: `(queryChange)` is what the user typed, your code debounces and lets the latest response win, and results are passed exactly as returned. The combobox never fetches.

```html
<volt-combobox label="Framework" [items]="frameworks" [(value)]="framework" />

<volt-combobox
  label="Owner"
  filterMode="manual"
  [items]="results()"
  [loading]="loading()"
  loadingText="Searching…"
  emptyText="No matches"
  [(value)]="owner"
  (queryChange)="search($event)"
/>
```

- Thousands of loaded options: `virtual` on `volt-combobox`, or `volt-virtual-options` inside `volt-select-content`. Fixed row height, unique values.
- `<select voltNativeSelect>` is an attribute on a real `<select>`; there is no native-select element.
- One-time codes: `<volt-input-otp [formControl]="code" [length]="6" aria-label="Verification code" />`. Files: `volt-file-dropzone` and the `[voltFileUpload]` directive.

---

## Common examples

```html
<button voltButton type="submit">Save</button>
<a voltButton variant="outline" routerLink="/docs">Documentation</a>

<volt-card>
  <volt-card-header>
    <volt-card-title>Upgrade plan</volt-card-title>
    <volt-card-description>Choose the best plan for your team.</volt-card-description>
  </volt-card-header>
  <volt-card-content>Plan details.</volt-card-content>
  <volt-card-footer>
    <volt-button variant="outline">Cancel</volt-button>
    <volt-button>Continue</volt-button>
  </volt-card-footer>
</volt-card>

<volt-tabs [(value)]="activeTab">
  <volt-tabs-list>
    <volt-tabs-trigger value="account">Account</volt-tabs-trigger>
    <volt-tabs-trigger value="password">Password</volt-tabs-trigger>
  </volt-tabs-list>
  <volt-tabs-content value="account">Account settings.</volt-tabs-content>
  <volt-tabs-content value="password">Password settings.</volt-tabs-content>
</volt-tabs>

<volt-alert variant="destructive" role="alert">
  <volt-alert-title>Payment failed</volt-alert-title>
  <volt-alert-description>Update your card.</volt-alert-description>
</volt-alert>
```

Never write `<a routerLink><volt-button>…</volt-button></a>`: it nests two interactive elements. A blocked but focusable action uses `aria-disabled="true"` plus `aria-describedby` on `voltButton`; Volt only dims it, so guard the handler yourself.

Toasts need no element in your template:

```ts
// Fragment: inside a component
private readonly toast = inject(VoltToastService);

save(): void {
  this.toast.success('Changes saved');
}
```

---

## Blocks, layouts, patterns and starters are copied, not imported

They live on Volt UI Recipes (https://recipes.voltui.dev), not in `@voltui/components`. Look there before building a section, shell or workflow by hand.

```bash
npx @voltui/cli composition add recipes/settings-form --mode=package --dry-run
npx @voltui/cli starter add admin --mode=copy --dry-run
```

Read the plan, then run without `--dry-run`. Add `--base=quartz` for the Quartz backend. The CLI keeps customised components and never edits routes, `app.config.ts` or styles. Connect the `fake*` functions to your services.

---

## Rules for the AI assistant

1. **Detect distribution and backend first**; match the project and never mix.
2. **Do not invent selectors, inputs or outputs.** Check the source files or the Volt MCP `get_component` tool.
3. **Volt first**: reuse an atom before hand-building UI, and do not import `ng-primitives` or `@quartz-headless/*` in application code.
4. **Overlays are template-based** and need a title and, for dialogs, a description.
5. **Semantic Tailwind tokens** only.
6. **Never nest interactive elements.**
7. Import `ReactiveFormsModule` or `FormsModule` when binding forms.
8. Run the project's own typecheck, tests and build after changes.

---

## MCP server, skills and installer

- **MCP server**: `https://voltui.dev/api/mcp` (Streamable HTTP). The source of exact facts.
- **Installer**: `npx @voltui/agent <claude|codex|opencode|cursor|windsurf|copilot|gemini|vscode>` writes the MCP entry and the skills or rules block; `npx @voltui/agent doctor` checks them.

Tools: `list_components`, `find_components`, `get_component`, `get_usage_example`, `get_theme_info`, `get_project_info`, `find_compositions`, `generate_cli_command`, `generate_composition_command`. Pass the project's `mode` (`package` | `copy`), `backend` (`ng-primitives` | `quartz`) and installed versions, so the answer matches the project.

The MCP server describes the library's source, which can be ahead of npm; `get_project_info` lists what npm does not serve yet. Never recommend an unpublished version.

## Troubleshooting

- **Unknown element or class**: the component is not imported, or (copy mode) not added: `npx @voltui/cli add <name>`.
- **Overlay does not open**: the trigger needs the attribute directive imported and pointing at an `<ng-template>`.
- **Form value not updating**: import `ReactiveFormsModule` / `FormsModule`.
- **Styles missing**: import the theme CSS after `@import 'tailwindcss'`.
- **A service or theme seems ignored**: both `@voltui/components` and `@voltui/components/quartz` are imported; keep one.
