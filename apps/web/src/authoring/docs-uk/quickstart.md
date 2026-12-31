---
title: 'Швидкий старт'
description: 'Відрендерте перший Button з Volt UI в Angular-застосунку: вимоги, команди, глобальні стилі та компонент — через пакет npm або копіювання CLI.'
group: 'Перші кроки'
order: 2
---

Ця сторінка доводить Angular-застосунок до одного стилізованого Button. Оберіть, як код потрапить у ваш проєкт. Обидва способи дають той самий компонент і ту саму тему за замовчуванням:

- **Встановити пакет** (рекомендовано). Імпортуйте компоненти з `@voltui/components` й отримуйте виправлення з кожним релізом.
- **Скопіювати через CLI**. Код опиняється в `src/app/ui`, а CSS теми — в `src/styles/volt`. Кожен рядок належить вам, і застосунок не залежить від `@voltui/components`.

Усі команди нижче використовують headless-бекенд за замовчуванням — **ng-primitives**. Експериментальний бекенд Quartz Headless описано [наприкінці сторінки](#headless-бекенд).

## Вимоги

| Що           | Версія                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Angular      | 21.2 або новіший, або 22, зі standalone-компонентами                   |
| Tailwind CSS | v4, через PostCSS (без `tailwind.config.js`)                           |
| Бекенд       | ng-primitives (за замовчуванням). Quartz Headless — експериментальний. |

Якщо застосунок ще не використовує Tailwind CSS v4, встановіть його та створіть `.postcssrc.json` у корені проєкту:

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

:::code .postcssrc.json

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

## Встановіть і відрендерте Button

:::tabs Спосіб розповсюдження

:::tab Встановити пакет

Встановіть пакет і Angular CDK — обов'язкову peer-залежність, якої новий Angular-застосунок ще не має. Решта пакетів часу виконання приходить разом із `@voltui/components`:

Для Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

Для Angular 21.2 або новішої версії 21:

```bash
npm install @voltui/components @angular/cdk@21
```

Тримайте `@angular/cdk` на тій самій мажорній версії, що й Angular: інакше npm обере найновішу, яку старіший Angular не може встановити.

Імпортуйте тему один раз, після Tailwind:

:::code src/styles.css

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Потім імпортуйте Button з пакета. Його селектор — `volt-button`, клас — `VoltButton`:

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

:::tab Скопіювати через CLI

Виконайте три команди з кореня проєкту:

```bash
npx @voltui/cli init
npx @voltui/cli add button --install
npx @voltui/cli theme add volt-sharp
```

`init` створює `src/app/ui`. `add button --install` копіює Button і потрібні йому файли, а потім встановлює пакети часу виконання: `ng-primitives`, `class-variance-authority`, `clsx` і `tailwind-merge`. `theme add` копіює тему за замовчуванням (палітру `volt` і стиль `sharp`) у `src/styles/volt`. CLI ніколи не редагує вашу таблицю стилів, тож імпортуйте тему самостійно, після Tailwind:

:::code src/styles.css

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

Потім імпортуйте скопійований Button. Його селектор — `ui-button`, клас — `UiButton`:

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

## Очікуваний результат

Запустіть `ng serve`. Кнопка рендериться з темою за замовчуванням, саме так:

::demo[quickstart-button]

Якщо вона показується простим текстом без відступів і кольору, Tailwind не обробляє таблицю стилів. Перевірте, що `.postcssrc.json` існує і що `@import 'tailwindcss'` стоїть перед темою.

## Процес, що закінчується редагованим Angular, а не залежністю від постачальника

CLI розв’язує залежності між компонентами, пише читабельні файли й тримає селектори узгодженими з процесом, у центрі якого код.

### Додавайте компоненти однією командою

CLI розв'язує залежності між компонентами й записує читабельні файли в `src/app/ui`. `volt theme add` копіює ще й CSS теми, тож застосунок, що лише копіює, ніколи не залежить від пакета.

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

### Використовуйте їх як власний код Angular

Standalone-компоненти, сигнальні inputs і OnPush усюди. Імпортуйте їх із `./ui`, і вони поводяться як решта вашого застосунку.

:::code settings.page.html

```html
<!-- imports: [UiFormField, UiLabel, UiInput, UiButton] -->
<ui-form-field>
  <ui-label>Workspace</ui-label>
  <ui-input [(value)]="name" />
</ui-form-field>

<ui-button (click)="save()">Save</ui-button>
```

### Поведінка вже всередині

ng-primitives відповідає за фокус, навігацію клавіатурою, оверлеї та контракти ARIA, а Volt UI — за стилі, готові до продукту.

```text
# ui-select. Keys: ↑ ↓ Enter Esc
- combobox "City" [expanded]
- listbox:
  - option "Kyiv"
  - option "Madrid" [selected]
  - option "Valencia" [disabled]
```

### Задайте бренд один раз, під час запуску

`provideVoltTheme()` зі скопійованого `./ui/theme` задає палітру, форму й темний режим на сервері та в браузері, тож уже перший кадр має ваш бренд.

:::code app.config.ts

```ts
// styles.css: @import './styles/volt/presets/ember-soft.css';
import { ApplicationConfig } from '@angular/core';
import { provideVoltTheme } from './ui/theme';

export const appConfig: ApplicationConfig = {
  providers: [provideVoltTheme({ color: 'ember', style: 'soft', dark: false })],
};
```

### Змінюйте будь-який рядок. Нічого не треба «виймати»

Варіанти лежать у CVA-файлі поруч із кожним компонентом, а класи об’єднуються через `cn()`. Додайте розмір, перейменуйте input, видаліть зайве.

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

### Нехай ваш агент пише у стилі Volt

`npx @voltui/agent` встановлює MCP-сервер, skill і правила для редактора, тож Claude Code, Cursor чи Copilot одразу беруть правильний селектор.

```bash
$ npx @voltui/agent claude

Claude Code
  created   .mcp.json
  created   .claude/skills/volt-ui/SKILL.md
  → Restart Claude Code for the MCP server and skill to load.
```

## Headless-бекенд

Бекенд змінює те, що працює всередині, а не вигляд Volt чи його гарантії. Обирайте його незалежно від того, як код потрапляє у ваш проєкт.

- **ng-primitives** (типовий). Усі компоненти (44), на Angular 21.2+, 22.
- **Quartz Headless** (експериментальний). 44 із 44 компонентів: 34 мають реалізацію на Quartz, а 10 не використовують жодного рушія. Чисто встановлюється на Angular 21.2+, 22.

Обидва бекенди мають ті самі класи й читають ті самі дизайн-токени, тож тема виглядає однаково на кожному. Де API рушія справді відрізняється, сторінка компонента каже про це поруч із відповідним API. Сторінки компонентів запускають живі демо на бекенді, який ви оберете в їхньому меню Headless-бекенд.

ng-primitives — бекенд за замовчуванням, він охоплює всі компоненти на Angular 21.2+ і 22. Quartz Headless — **експериментальний**. Щоб спробувати його, додайте `--base=quartz` до `volt init` і `volt add` або встановіть `@quartz-headless/core` і `@quartz-headless/primitives` поруч із пакетом та імпортуйте з `@voltui/components/quartz`. Quartz Headless підтримує ті самі версії Angular. [Зафіксовані відмінності](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) показують, чого в ньому ще немає.

## Наступні кроки

- [Перегляньте компоненти](/uk/docs/components): живий перегляд, API та код кожного компонента.
- [Теми](/uk/docs/themes): п'ять палітр, п'ять стилів і темний режим. `provideVoltTheme()` задає їх під час запуску.
- [Theme Studio](/uk/create-theme): створіть власну палітру та експортуйте її.
- [Версіонування та стабільність](/uk/docs/versioning): що обіцяють статуси Stable, Beta та Experimental.
- [Volt UI Recipes](https://recipes.voltui.dev/uk): готові секції, макети та стартери з цих компонентів.
- [Інтеграція зі ШІ](/uk/docs/mcp): дайте своєму агенту каталог через MCP.
