# Plan 30 — La primera hora de quien llega

**Estado:** implementado en `fix/audit-first-hour`, sin subir. Quedan abiertas las propuestas de abajo, que decide el
propietario. **Prioridad:** P0–P2. Origen: auditoría externa sobre `92229ca` (diciembre de 2026).

Qué cambió está en `CHANGELOG.md` («Unreleased»). Este documento guarda solo lo que falta por decidir o por escribir en
Glossa.

## 1. Textos para Glossa

El servidor MCP de Glossa rechazó la sesión (401, sin `GLOSSA_TOKEN`), así que nada de esto está escrito allí. Lee cada
clave antes de cambiarla. Los marcados como **nueva** necesitan después `pnpm dev` para refrescar el contrato y un cambio
de código que los use.

### Hoja de ruta

La página ya separa lo entregado, pero estos textos siguen describiendo una lista en la que cada punto depende del
anterior.

| Clave                                                      | en                                                                                                                       | es                                                                                                                      | uk                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `guide.roadmapPage.lede`                                   | What comes next for Volt UI, and what has already shipped.                                                               | Lo que viene en Volt UI y lo que ya está publicado.                                                                     | Що далі у Volt UI і що вже випущено.                                                                                  |
| `guide.roadmapPage.howToBody`                              | There are no dates here on purpose. Open work comes first; below it, what has shipped, with the release that brought it. | Aquí no hay fechas a propósito. Primero va el trabajo pendiente; debajo, lo entregado, con la versión que lo trajo.     | Дат тут немає навмисно. Спочатку — відкрита робота, нижче — уже випущене з версією, у якій воно з'явилося.            |
| `seo.roadmap.description`                                  | What comes next for Volt UI and what has already shipped, with the release that brought it.                              | Lo que viene en Volt UI y lo que ya está publicado, con la versión que lo trajo.                                        | Що далі у Volt UI і що вже випущено, з версією, у якій воно з'явилося.                                                |
| `guide.roadmapPage.statuses.delivered` (**nueva**)         | Shipped in {$release}                                                                                                    | Publicado en {$release}                                                                                                 | Випущено в {$release}                                                                                                 |
| `guide.roadmapPage.v2.deliveredTitle` (**nueva**)          | Already shipped                                                                                                          | Ya publicado                                                                                                            | Уже випущено                                                                                                          |
| `guide.roadmapPage.v2.items.assistive.title` (**nueva**)   | Screen-reader sessions                                                                                                   | Sesiones con lector de pantalla                                                                                         | Перевірка з програмами читання з екрана                                                                               |
| `guide.roadmapPage.v2.items.assistive.summary` (**nueva**) | Keyboard, focus and ARIA are tested in three browsers. VoiceOver, NVDA and TalkBack are still to be run by a person.     | El teclado, el foco y ARIA se prueban en tres navegadores. Falta que una persona pruebe con VoiceOver, NVDA y TalkBack. | Клавіатуру, фокус і ARIA перевірено у трьох браузерах. Перевірку з VoiceOver, NVDA і TalkBack ще має виконати людина. |

### «Accessible» sin matizar

Hasta que haya sesiones con lector de pantalla, estos textos prometen más de lo que está probado. La propuesta dice lo
comprobado.

| Clave                          | en                                                                                                                                                                                                                                                                               | es                                                                                                                                                                                                                                                                                              | uk                                                                                                                                                                                                                                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `landing.hero.lede`            | Install the package and import themeable components with keyboard support built in, or copy their source with the CLI and own every line. Same components and same themes, either way.                                                                                           | Instala el paquete e importa componentes personalizables que se manejan con el teclado, o copia su código con la CLI y haz tuya cada línea. Los mismos componentes y los mismos temas, elijas lo que elijas.                                                                                    | Встановіть пакет та імпортуйте компоненти з темами й підтримкою клавіатури або скопіюйте їхній код через CLI — і кожен рядок стане вашим. Ті самі компоненти й ті самі теми в обох випадках.                                                                                     |
| `landing.cta.body`             | Explore {$components} components, {$themes} theme combinations, and an AI-ready workflow.                                                                                                                                                                                        | Explora {$components} componentes, {$themes} combinaciones de tema y un flujo listo para IA.                                                                                                                                                                                                    | Огляньте {$components} компонентів, {$themes} комбінацій тем і процес, готовий до ШІ.                                                                                                                                                                                            |
| `guide.intro.lede`             | Volt UI is a collection of reusable Angular components. Keyboard, focus and ARIA behaviour comes from ng-primitives and is tested in three browsers; screen-reader sessions are still pending. Inspired by shadcn/ui, you can copy and customize components to match your needs. | Volt UI es una colección de componentes de Angular reutilizables. El teclado, el foco y ARIA vienen de ng-primitives y se prueban en tres navegadores; faltan las sesiones con lector de pantalla. Inspirado en shadcn/ui: puedes copiar y personalizar los componentes según lo que necesites. | Volt UI — це набір багаторазових компонентів Angular. Клавіатура, фокус і ARIA надходять з ng-primitives і перевіряються у трьох браузерах; перевірка з програмами читання з екрана ще попереду. Натхненний shadcn/ui: компоненти можна копіювати та змінювати під свої потреби. |
| `components.index.description` | Reusable components built with Angular and Tailwind CSS. Each one includes source code that you can copy and customize.                                                                                                                                                          | Componentes reutilizables construidos con Angular y Tailwind CSS. Cada uno incluye el código fuente para que lo copies y lo adaptes.                                                                                                                                                            | Багаторазові компоненти на Angular і Tailwind CSS. До кожного додається вихідний код, який можна скопіювати й змінити.                                                                                                                                                           |
| `seo.home.description`         | Angular components built on ng-primitives with signals, zoneless change detection and Tailwind CSS v4. Install the package or copy the source with the CLI.                                                                                                                      | Componentes Angular basados en ng-primitives, con signals, detección de cambios sin zone.js y Tailwind CSS v4. Instala el paquete o copia el código fuente con la CLI.                                                                                                                          | Компоненти Angular на основі ng-primitives із signals, zoneless-визначенням змін і Tailwind CSS v4. Встановіть пакет або скопіюйте вихідний код за допомогою CLI.                                                                                                                |
| `seo.component.description`    | The Volt UI {$name} component for Angular: live examples, usage code and API reference. Built on ng-primitives and styled with Tailwind CSS v4.                                                                                                                                  | El componente {$name} de Volt UI para Angular: ejemplos en vivo, código de uso y referencia de la API. Basado en ng-primitives y con estilos de Tailwind CSS v4.                                                                                                                                | Компонент {$name} Volt UI для Angular: живі приклади, код використання та довідник API. На основі ng-primitives і зі стилями Tailwind CSS v4.                                                                                                                                    |
| `seo.introduction.description` | Get started with Volt UI: Angular components inspired by shadcn/ui and built on ng-primitives. Install the package or copy components into your project.                                                                                                                         | Empieza con Volt UI: componentes Angular inspirados en shadcn/ui y construidos sobre ng-primitives. Instala el paquete o copia los componentes en tu proyecto.                                                                                                                                  | Почніть роботу з Volt UI: компоненти Angular, натхненні shadcn/ui та побудовані на ng-primitives. Встановіть пакет або скопіюйте компоненти у свій проєкт.                                                                                                                       |

### Una sola cifra

La cifra ya es la misma en todas partes (44). Solo cambia el nombre: «families» cuenta también `theme`.

| Clave                             | en                                                                                                              | es                                                                                                         | uk                                                                                                                  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `landing.backends.ngpBody`        | All {$total} components, on Angular {$angular}.                                                                 | Los {$total} componentes, en Angular {$angular}.                                                           | Усі компоненти ({$total}), на Angular {$angular}.                                                                   |
| `landing.backends.quartzCoverage` | {$covered} of {$total} components: {$own} with a Quartz implementation and {$shared} that use no engine at all. | {$covered} de {$total} componentes: {$own} con implementación Quartz y {$shared} que no usan ningún motor. | {$covered} із {$total} компонентів: {$own} мають реалізацію на Quartz, а {$shared} не використовують жодного рушія. |

### Button

| Clave                                                                         | en                                                                                                                                                                | es                                                                                                                                                                              | uk                                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components.button.classNote` (**nueva**, bajo el ejemplo, con `<app-prose>`) | Prefer `<button voltButton>`. On `<volt-button>`, a static `class` stays on the host and is also applied to the button inside, so margins and widths count twice. | Usa mejor `<button voltButton>`. En `<volt-button>`, un `class` estático se queda en el host y además se aplica al botón interior: los márgenes y los anchos cuentan dos veces. | Краще використовуйте `<button voltButton>`. У `<volt-button>` статичний `class` лишається на хості й також застосовується до внутрішньої кнопки, тож відступи й ширина рахуються двічі. |

## 2. Portada: qué fusionar

Mide 10 667 px a 1280 de ancho y 15 227 px a 390. Dos secciones ocupan el 44 % en escritorio y cuentan casi lo mismo:

| Tarjeta de «Production behavior first» (2077 px) | Paso de «A workflow that ends…» (2626 px) |
| ------------------------------------------------ | ----------------------------------------- |
| Own the source                                   | Install, Customize                        |
| Designed as a system                             | Theme (y la sección Theme playground)     |
| Ready for your AI agent                          | Automate                                  |
| Behavior built in                                | ninguno                                   |

- **A (recomendada):** quitar la sección de tarjetas y convertir «Behavior built in» en un paso del recorrido. No se
  pierde ningún argumento. Ahorro estimado: unos 1550 px en escritorio.
- **B:** A, y además llevar «Dual backend» a la página Quickstart, dejando en la portada una línea con enlace. Unos 1100 px
  más.
- **C:** dejarla como está; ya enseña los componentes nada más pasar el inicio.

## 3. Select: el valor inicial se ve sin su texto

Con `value="es"` y sin `displayWith`, el botón muestra «es» y no «España»: las opciones no existen hasta que se abre la
lista.

- **A (recomendada): aviso en desarrollo.** Al montarse la opción seleccionada, si `displayWith` no se ha pasado y su
  texto no coincide con `String(value)`, un `console.warn` por Select con la línea que falta. Aditivo, sin efecto en
  producción, con el patrón de `warnOnFocusableHost`. Límite: avisa al abrir la lista, no al cargar la página.
- **B: recordar el texto de la opción elegida.** Corrige el botón después de la primera elección, pero no el valor
  inicial, y mostraría dos textos distintos para el mismo valor. No la recomiendo.
- **C: `options` con valor y etiqueta.** Lo resuelve del todo, pero es una segunda forma de escribir las opciones. Mejor
  valorarla para la 2.0.

**Hecho (A, aprobado el 2026-12-24).** El límite de arriba no existe: las opciones proyectadas se crean con la página, así que
el aviso sale al cargar, con la lista cerrada, en los dos motores.

## 4. Documentos y carpetas que se pueden retirar

Aprobado por el mantenedor el 2026-12-24 y hecho: los planes están en `specs/archive/` y `specs/archive/v2/`, y se han
borrado las dos guías, `.kimi/` y `.gemini/`. Lo que sigue es la propuesta original.

**Archivables en `specs/archive/`** (terminados, sin uso en código ni CI):

- `specs/plans/`: `site-production-quality.md`, `storybook.md`, `v0.7.md`, `v0.8.md`, `v1.0.md`, `v1.1.md`, `v1.3.md`,
  `v1.4.md`, `v1.6.md`, `v1.7.md`, `v1.8.md`.
- Los mismos, pero actualizando antes una referencia: `v0.9.md` (`CLAUDE.md`), `v1.2.md`
  (`component-metadata.ts`), `v1.5.md` (`RELEASING.md`), `theme-consolidation.md` (`docs/quality/theme-verification.md`) y
  `reliability-dogfood-agent-dx.md` (`scripts/generate-behavior-matrix.mjs`).
- `specs/v2/plans/01` a `28`: ejecutados. Varios archivos los citan por ruta, así que conviene moverlos en un cambio propio
  que corrija los enlaces. `/run-plan` busca en `specs/plans/`, no aquí.

**Se quedan:** `GUARDRAILS.md`, `TESTING.md`, `state-ownership.md`, `patterns/`, `SPEC.md`, los dos generados
(`behavioral-contracts.md`, `dogfood-inventory.md`), `api-freeze-0.9.md` (lo enlaza el README),
`v2/{README,SDD,AUDIT}.md` y `v2/bundle-baseline.json` (lo lee la CI).

**Candidatos a borrar fuera de `specs/`:** `docs/ANALOGJS_USAGE.md` (importa un archivo de otro proyecto) y
`docs/ANGULAR_USAGE.md` (guía genérica). Nadie los enlaza.

| Carpeta                                    | Recomendación                       | Motivo                                                                    |
| ------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------- |
| `.claude/`, `.codex/`, `.agents/`, `.rtk/` | Conservar                           | En uso; `.agents/skills/volt-ui*` se genera y `check:generated` lo vigila |
| `.kimi-code/`                              | Conservar si se usa Kimi            | Es la que mantiene Agentyx                                                |
| `.kimi/`                                   | Borrar                              | Sustituida por `.kimi-code/`; sin cambios desde abril                     |
| `.gemini/`                                 | Borrar, o corregir si se usa Gemini | Descarga la última `@ng-primitives/mcp`, justo lo que `CLAUDE.md` prohíbe |

## 5. Encontrado de paso

- Los ejemplos de Radio y de Combobox en la web no tienen una etiqueta visible ni un nombre de grupo propio.
- `check:published` no veía los tipos que el paquete exporta con `export type { … }` y daba por falsas dos afirmaciones ciertas
  sobre 1.10.0. Corregido.
- `pnpm dev` dejó de arrancar con el cambio de traducciones de este mismo plan; está corregido y tiene test.
