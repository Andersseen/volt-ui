---
title: Копіювання рецепта
description: Встановіть те, що потрібно блоку, макету чи патерну, скопіюйте його код як npm-пакет або з компонентами, скопійованими через CLI, і перевірте, що він компілюється у вашому проєкті.
group: Початок роботи
order: 2
---

Кожна сторінка завершується панеллю з **кодом**. Над кодом виберіть, як ваш проєкт використовує Volt UI; код, кнопка копіювання та команди встановлення відповідають цьому вибору.

| Режим           | Імпортує Volt з                  | Назви             | Встановлення                                                                           |
| --------------- | -------------------------------- | ----------------- | -------------------------------------------------------------------------------------- |
| **npm-пакет**   | `@voltui/components`             | `Volt*`, `volt-*` | `pnpm add @voltui/components @angular/cdk@<мажорна версія Angular>` + зазначені пакети |
| **Копія (CLI)** | `../ui/<компонент>` (ваші копії) | `Ui*`, `ui-*`     | `npx @voltui/cli add …` + зазначені пакети                                             |

Вибір зберігається, коли ви переходите між сторінками. Обидві версії кожного запису компілюються в CI, у чистому проєкті, з пакетами, які встановлює споживач.

## Уперше з Volt UI?

Новий застосунок Angular не має ні Tailwind CSS v4, ні теми Volt. Без них блок компілюється, але показується без стилів. Ось увесь шлях для одного блоку, від порожнього проєкту; решта посібника пояснює кожну частину.

Налаштуйте Tailwind CSS один раз, з кореня проєкту:

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

:::code .postcssrc.json

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

Додайте блок і підключіть тему після Tailwind:

:::tabs Режим розповсюдження

:::tab npm-пакет

```bash
npx @voltui/cli composition add blocks/hero --mode=package --install
```

:::code src/styles.css

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

:::tab Копія (CLI)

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

Покажіть його. У кожному доданому файлі є назва його класу та селектор:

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

Запустіть `ng serve`: hero виглядає так само, як у попередньому перегляді. Рядок `@source` не потрібен: тема пакета реєструє власні класи, а файли в `src/` Tailwind читає сам.

## Якщо додаєте кілька блоків

Новий проєкт Angular попереджає, коли перше завантаження перевищує 500 kB без стиснення (`bundle initial exceeded maximum budget`), а після 1 MB збірка завершується помилкою. Два-три блоки на одній сторінці можуть викликати це попередження: воно не означає, що щось зламано. Завантажуйте блоки, розташовані нижче першого екрана, коли вони з’являються на екрані, і їхній код перестане враховуватися:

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

Якщо сторінці потрібно більше від самого початку, збільште `budgets` в `angular.json` до розміру, який вас влаштовує.

## 1. Встановіть потрібне

Виконайте команди під кодом. Вони зчитуються з самого коду, тож не можуть застаріти:

- **npm-пакет**: `@voltui/components` і будь-який інший пакет, який імпортує запис (більшість використовує `lumen-icons` для іконок).
- **Копія (CLI)**: `npx @voltui/cli add` з усіма компонентами Volt, які імпортує запис. CLI копіює і їхні залежності та показує потрібні їм npm-пакети (додайте `--install`, щоб встановити їх). Потім — інші пакети, які імпортує запис.

## 2. Скопіюйте файли

Скористайтеся кнопкою **Копіювати**. Збережіть назву файлу й скопіюйте в ту саму теку будь-який допоміжний файл, показаний нижче (наприклад, `contact-map.data.ts`).

- **npm-пакет**: збережіть його там, де ваш проєкт тримає функціональність, наприклад `src/app/pricing-tiers/pricing-tiers.ts`.
- **Копія (CLI)**: збережіть його в `src/app/<тека>/`. Його імпорти вказують на `../ui/<компонент>`, тобто `src/app/ui/`, куди за замовчуванням пише `volt add`. Якщо ваші компоненти лежать деінде, змініть ці шляхи.

## 3. Використайте його

```ts
import { Component } from '@angular/core';
import { PricingTiers } from './pricing-tiers/pricing-tiers';

@Component({
  imports: [PricingTiers],
  template: `<app-pricing-tiers />`,
})
export class PricingPage {}
```

## 4. Застосуйте тему

Записи використовують лише токени теми (`bg-primary`, `rounded-md`), тож діють ваша тема Volt і темний режим. Жодного брендування.

> [!NOTE]
> Патерни містять функцію `fake*` (`fakeSave`, `fakeSearch`, `fakeFetch`), яка заміняє ваш сервіс. Замініть її; див. [Патерни робочих процесів](/uk/docs/workflow-patterns).
