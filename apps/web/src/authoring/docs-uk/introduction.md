---
title: 'Вступ'
description: 'Volt UI — це набір багаторазових доступних компонентів Angular, натхненний shadcn/ui. Встановіть пакет або скопіюйте вихідний код у свій проєкт і змінюйте його як власний.'
group: 'Перші кроки'
order: 1
---

> [!TIP]
> Уперше з Volt UI? [Швидкий старт](/uk/docs/quickstart) рендерить один Button за кілька команд — через CLI або пакет npm. Ця сторінка пояснює варіанти, що стоять за ним.

::demo[availability-quartz]

<!-- backend-coverage:start -->

Компоненти побудовано на [ng-primitives](https://ng-primitives.dev). Друга, **експериментальна** точка входу, `@voltui/components/quartz`, має версію на Quartz Headless для 45 із 45 родин компонентів: 34 з власною реалізацією та 11, яким не потрібен headless-рушій і які мають спільний код. Покриття не означає однакову поведінку: [зафіксовані відмінності](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) перелічують вхідні параметри та назви, яких немає в Quartz. Quartz Headless 0.20.0 встановлюється на Angular 21.2+ і 22 зі звичайною перевіркою peer-залежностей npm.

<!-- backend-coverage:end -->

## Варіанти встановлення

Є три способи використати компоненти Volt UI у вашому проєкті:

### Варіант 1: пакет npm

Встановіть бібліотеку напряму з npm та імпортуйте компоненти у своєму проєкті.

Для Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

Для Angular 21.2 або новішої версії 21:

```bash
npm install @voltui/components @angular/cdk@21
```

Тримайте `@angular/cdk` на тій самій мажорній версії, що й Angular: інакше npm обере найновішу, яку старіший Angular не може встановити.

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Далі імпортуйте: `from '@voltui/components'`.

### Варіант 2: CLI (у стилі shadcn)

Скопіюйте вихідні файли компонентів у проєкт із префіксом ui-*. Повне налаштування.

```bash
npx @voltui/cli init
npx @voltui/cli add button card input --install
npx @voltui/cli theme add volt-sharp
```

Використовуйте `--dry-run`, щоб побачити файли наперед, і `--force`, щоб перезаписати вже змінені компоненти.
Щоб побачити, що нова версія змінює в компоненті, який ви налаштували, запустіть `volt diff <компонент>`
цієї версії: команда лише читає файли, а для копій, доданих з `--track`, ще й показує, хто змінив
кожен файл — ви чи Volt.

::demo[availability-cli]

### Варіант 3: копіювати та вставити

Перегляньте демо компонентів і скопіюйте код напряму. Повний контроль над реалізацією. [Переглянути компоненти](/uk/docs/components)

## Домовленості щодо назв

Volt UI використовує різні префікси для коду бібліотеки та для того, що генерує CLI.

| Контекст       | Селектор               | Назва класу | Шлях імпорту           |
| -------------- | ---------------------- | ----------- | ---------------------- |
| Код бібліотеки | `volt-*` / `[voltXxx]` | `VoltXxx`   | `'@voltui/components'` |
| Вивід CLI      | `ui-*` / `[uiXxx]`     | `UiXxx`     | `'./ui/<component>'`   |

## Передумови

Перш ніж використовувати компоненти Volt UI, переконайтеся, що встановлено такі залежності:

### пакет npm

Залежності часу виконання додаються автоматично. Імпортуйте CSS теми один раз у глобальному файлі стилів.

Для Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

Для Angular 21.2 або новішої версії 21:

```bash
npm install @voltui/components @angular/cdk@21
```

### CLI / копіювання — залежності часу виконання

```bash
npm install ng-primitives @angular/cdk@22 class-variance-authority clsx tailwind-merge
```

Для Angular 21 використайте `@angular/cdk@21`. `volt add <компонент> --install` добирає версії самостійно.

Скопійовані компоненти не містять CSS. Скопіюйте тему як власні файли командою `volt theme add` (CLI 1.5.0+) — тоді застосунок, що лише копіює, не залежить від `@voltui/components`, — та імпортуйте її після Tailwind:

```bash
npx @voltui/cli theme add volt-sharp
```

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

Або встановіть `@voltui/components` лише заради таблиці стилів та імпортуйте два рядки з розділу Tailwind CSS v4.

### Tailwind CSS v4

Компоненти Volt містять критичний CSS компонування, тож користувачам npm-пакета не потрібна директива `@source` для `node_modules`.

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

Потім створіть `.postcssrc.json` із плагіном PostCSS та імпортуйте Tailwind **перед** темою у глобальній таблиці стилів (`src/styles.css`). Без обох кроків Tailwind нічого не генерує: компоненти втрачають утиліти відступів і розмітки, як і будь-яка скопійована композиція.

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

## Система тем

Volt UI надає семантичні токени Tailwind через CSS custom properties. Налаштуйте тему у конфігурації застосунку.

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

Додайте `density: 'compact' | 'comfortable' | 'spacious'`, щоб задати шкалу відступів (з `@voltui/components` 1.4.1).

::demo[availability-theme-density]

## Структура проєкту

При використанні CLI компоненти додаються до теки ui вашого проєкту:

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

## Використання

Після додавання компонента імпортуйте та використайте його у своїх компонентах Angular:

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

## Компоненти-оверлеї

Dialog, drawer, popover, tooltip і dropdown-menu використовують директиву-атрибут як тригер, що посилається на `<ng-template>` із вмістом накладки.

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

## Каталог компонентів

Компоненти з позначкою **стабільний** мають усталений API, тести, що перевіряють їхню власну поведінку, і задокументоване використання. **Бета** позначає нещодавні додатки, чий API ще може змінитися в мінорному релізі. Повна політика — у розділі [Версіонування та стабільність](/uk/docs/versioning).

::demo[component-catalog]

## Інструменти ШІ для користувачів

Volt UI пропонує три взаємодоповнювальні способи дати ШІ-асистентам повний контекст про свої компоненти, селектори та домовленості.

- [Skills для агентів](/uk/docs/ai-skill) — Короткі посібники для Claude Code, Codex і OpenCode: коли використовувати Volt, який компонент підходить і як його поєднувати.
- [Сервер MCP](/uk/docs/ai-mcp) — Розміщені інструменти MCP для переліку компонентів, отримання прикладів і генерування команд CLI.
- [Довідник промптів](/uk/docs/ai-prompt) — Промпт в одному файлі, який можна вставити в будь-який чат LLM, щоб отримати правильні селектори та приклади.

## Наступні кроки

- [Швидкий старт](/uk/docs/quickstart) — Відрендерте перший компонент крок за кроком.
- [Теми](/uk/docs/themes) — Дізнайтеся, як налаштувати кольори, типографіку та темний режим.
- [Компоненти](/uk/docs/components) — Перегляньте всі доступні компоненти з прикладами та кодом.
- [Інтеграція зі ШІ](/uk/docs/mcp) — Налаштуйте сервер MCP і сніпети IDE для Claude, Cursor, Copilot та інших.
