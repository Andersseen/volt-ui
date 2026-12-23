---
title: 'Select'
description: 'Показує список варіантів на вибір, який відкриває кнопка.'
group: 'Форми'
order: 13
---

## Приклад

::demo[select-example]

Приклад вище — це цей файл, відрендерений наживо:

::source{file="apps/web/src/app/doqs/examples/select-example.ts" title="select-example.ts"}

### Нативний select

Легша альтернатива до `volt-select` для простих випадків: це справжній нативний елемент `<select>` (повна поведінка мобільного та системного вибору, працює з `formControl`/`ngModel` без зусиль), стилізований під тему.

::demo[native-select-example]

::source{file="apps/web/src/app/doqs/examples/native-select-example.ts" title="native-select-example.ts"}

## Пісочниця

Змінюйте вхідні параметри та взаємодійте з попереднім переглядом: панель подій показує, що випромінює компонент, а код відповідає вашим налаштуванням.

::playground[select]

## Форми та доступність

- Тригер — це нативний `<button role="combobox">` з `aria-expanded`, а поки список відкритий — з `aria-controls`, що вказує на спливний `role="listbox"`, і `aria-activedescendant` — на активний `role="option"`. Вибрані варіанти мають `aria-selected="true"`, вимкнені — `aria-disabled="true"`.
- Назвіть його через `<volt-label>` усередині `<volt-form-field>` або через `aria-label`. `required` задає `aria-required`.
- Клавіатура: стрілки відкривають список і переміщують між варіантами (пропускаючи вимкнені), Home і End переходять до першого й останнього, поки список відкритий, Enter або пробіл вибирають, Escape закриває, і фокус повертається на тригер. Введення літери не переходить до варіанта (пошуку за першими символами немає); для довгих списків використовуйте Listbox або Combobox.
- Спливний список додається до `<body>` (`container`) і перевертається, щоб лишатися у вікні (`flip`); він видаляється, коли select закривається або знищується.
- З Forms вибір повідомляє значення один раз. Елемент керування позначається торкнутим, коли фокус залишає select, — а не коли натискання вказівником переносить фокус у список, — тож обов’язковий select не показує помилку, поки користувач вибирає.
- Тригер показує значення через `displayWith` (за замовчуванням `String(value)`), бо підписи варіантів не рендеряться, поки список закритий. Передайте `displayWith`, щоб показати підпис.
- Точка входу Quartz: той самий контракт, включно з `container` та `flip`.

## Довгі списки

Розмістіть `volt-virtual-options` всередині `volt-select-content`, і монтуватимуться лише видимі рядки — в обох бекендах. Усі рядки мають висоту `itemSize` пікселів, значення унікальні, а весь список уже завантажено; передайте кожному `volt-select-item` значення `index`, яке отримує шаблон. Рядки змінної висоти, групи та віддалена пагінація не підтримуються.

::demo[availability-virtual-selection]

```html
<volt-select aria-label="City" [displayWith]="cityName">
  <volt-select-content>
    <volt-virtual-options [items]="cities" [itemLabel]="cityName" [itemSize]="32">
      <ng-template let-city let-index="index">
        <volt-select-item [value]="city" [index]="index">{{ city.name }}</volt-select-item>
      </ng-template>
    </volt-virtual-options>
  </volt-select-content>
</volt-select>
```

## Довідник API

::demo[api-select]

## Встановлення

Скопіюйте вихідний код у свій проєкт:

```bash
npx @voltui/cli add select
```

Або імпортуйте його з пакета:

Для Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

Для Angular 21.2 або новішої версії 21:

```bash
npm install @voltui/components @angular/cdk@21
```

Тримайте `@angular/cdk` на тій самій мажорній версії, що й Angular: інакше npm обере найновішу, яку старіший Angular не може встановити.

::demo[source-select]
