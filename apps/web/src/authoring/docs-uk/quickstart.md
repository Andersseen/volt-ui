---
title: 'Швидкий старт'
description: 'Відрендерте перший Button з Volt UI в Angular-застосунку: вимоги, команди, глобальні стилі та компонент — через копіювання CLI або пакет npm.'
group: 'Перші кроки'
order: 2
---

Ця сторінка доводить Angular-застосунок до одного стилізованого Button. Оберіть, як код потрапить у ваш проєкт. Обидва способи дають той самий компонент і ту саму тему за замовчуванням:

- **Скопіювати через CLI** (рекомендовано). Код опиняється в `src/app/ui`, а CSS теми — в `src/styles/volt`. Кожен рядок належить вам, і застосунок не залежить від `@voltui/components`.
- **Встановити пакет**. Імпортуйте компоненти з `@voltui/components` й отримуйте виправлення з кожним релізом.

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

:::

## Очікуваний результат

Запустіть `ng serve`. Кнопка рендериться з темою за замовчуванням, саме так:

::demo[quickstart-button]

Якщо вона показується простим текстом без відступів і кольору, Tailwind не обробляє таблицю стилів. Перевірте, що `.postcssrc.json` існує і що `@import 'tailwindcss'` стоїть перед темою.

## Headless-бекенд

ng-primitives — бекенд за замовчуванням, він охоплює всі компоненти на Angular 21.2+ і 22. Quartz Headless — **експериментальний**. Щоб спробувати його, додайте `--base=quartz` до `volt init` і `volt add` або встановіть `@quartz-headless/core` і `@quartz-headless/primitives` поруч із пакетом та імпортуйте з `@voltui/components/quartz`. Quartz Headless підтримує ті самі версії Angular. [Зафіксовані відмінності](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) показують, чого в ньому ще немає.

## Наступні кроки

- [Перегляньте компоненти](/uk/docs/components): живий перегляд, API та код кожного компонента.
- [Теми](/uk/docs/themes): п'ять палітр, п'ять стилів і темний режим. `provideVoltTheme()` задає їх під час запуску.
- [Theme Studio](/uk/create-theme): створіть власну палітру та експортуйте її.
- [Версіонування та стабільність](/uk/docs/versioning): що обіцяють статуси Stable, Beta та Experimental.
- [Volt UI Recipes](https://recipes.voltui.dev/uk): готові секції, макети та стартери з цих компонентів.
- [Інтеграція зі ШІ](/uk/docs/mcp): дайте своєму агенту каталог через MCP.
