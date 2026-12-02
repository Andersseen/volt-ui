# Plan 11 — Quartz para las 63 composiciones

**Estado:** implementado en `feat/quartz-composition-coverage` (2026-12-01). **Prioridad:** P2.
**SHA de entrada:** `e35bf26ef379ee11d9223ee40fb546c82feb8ba6` (merge de #266; `origin/main` no había avanzado).
**Entrega:** una iniciativa de tamaño minor, un PR. Sin publicar, sin desplegar, sin tocar la configuración de npm.

## Contexto verificado al empezar

| Paquete              | Fuente | npm `latest` (rev. 2026-12-01) |
| -------------------- | ------ | ------------------------------ |
| `@voltui/components` | 1.4.1  | 1.3.3                          |
| `@voltui/cli`        | 1.4.0  | 1.3.3                          |
| `@voltui/agent`      | 0.6.1  | 0.6.0                          |

Las versiones pendientes siguen sin publicar, así que el trabajo se pliega en ellas: componentes **minor** (exports Quartz
aditivos, en 1.4.1), CLI **minor** (registro generado con 63/63, en 1.4.0). El agente no cambia de fuente en este plan.
No se sube ni se salta ningún número.

Quartz: `@quartz-headless/core` y `@quartz-headless/primitives` **0.16.0** es la última versión publicada (`npm view`,
2026-12-01; no existe 0.16.1). Peers `@angular/*` `^21.0.0`. Se usa solo la API presente en el paquete instalado (leída de
sus `.d.ts` y de su FESM), no la de `main` upstream: ningún directivo de estado del Combobox posterior a 0.16.0.

Matriz al empezar (generada): 20 familias con implementación Quartz, 11 compartidas, 14 solo ng-primitives; 55 de 63
composiciones y ambos starters con Quartz.

## Las ocho composiciones bloqueadas (verificadas contra `cli/composition-registry.json`)

| Composición            | Familia que bloqueaba |
| ---------------------- | --------------------- |
| `blocks/hero-split`    | Progress              |
| `blocks/hero-product`  | Progress              |
| `layouts/analytics`    | Progress              |
| `blocks/playground`    | Slider                |
| `blocks/contact`       | Textarea              |
| `blocks/contact-map`   | Textarea              |
| `layouts/top-nav`      | Navigation Menu       |
| `recipes/async-search` | Combobox              |

El registro de ejecución del plan 10 decía «6 composiciones»; siempre fueron 8 (corregido allí).

## Primitivas de Quartz 0.16.0 usadas

| Familia         | Quartz                                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Progress        | `ProgressDirective` (host), `ProgressTrackDirective`, `ProgressIndicatorDirective`                                                                                                                      |
| Slider          | `SliderDirective` (host), `SliderTrackDirective`, `SliderRangeDirective`, `SliderThumbDirective`                                                                                                        |
| Textarea        | ninguna (no existe primitiva; ver decisión 3)                                                                                                                                                           |
| Navigation Menu | `NavigationMenuDirective`, `NavigationMenuListDirective`, `NavigationMenuItemDirective`, `NavigationMenuTriggerDirective`, `NavigationMenuLinkDirective`; el panel se entrega con `setContent` del ítem |
| Combobox        | `ComboboxDirective`, `ComboboxInputDirective`, `ComboboxTriggerDirective`, `ComboboxListboxDirective`, `ComboboxOptionDirective`                                                                        |

No se usa `@quartz-headless/primitives/forms` (dos CVA); ni `ComboboxGroup*`/`ComboboxSeparator` (Volt no expone grupos de
combobox); ni `ComboboxContentDirective` (el panel se pasa por la entrada `content`).

## Decisiones

1. **Mismo contrato, implementación aparte.** Cada familia vive en `lib/quartz/<name>/`, se exporta desde
   `quartz-api.ts` y la clasifica `cli/lib/backend-support.js` como «Quartz implementation». Nada de las tablas de
   compatibilidad se escribe a mano.
2. **Volt conserva lo que Quartz 0.16 no da.** ControlValueAccessor propio en Slider, Textarea y Combobox; región viva
   única del Combobox; `queryChange` leído del evento `input`; marca de destino actual (`aria-current` del tipo `current`)
   del enlace de navegación; hooks `data-*` de cada familia.
3. **Textarea: adaptador nativo, no compartido.** Un `<textarea>` no necesita motor, pero su cableado con el form field
   depende de la entrada (ng-primitives `injectFormFieldState` frente al registro Quartz de Volt). Una fuente compartida
   tendría que elegir uno de los dos; se replica el patrón de `quartz/input` (el adaptador Quartz usa `injectVoltFormControl`)
   y los ids pasan a `injectVoltId`. No se inventa una primitiva.
4. **Combobox: el valor es de Volt.** Quartz 0.16 anula la selección en cuanto el texto deja de coincidir con su etiqueta;
   el contrato de Volt (prueba «keeps the selection») exige conservarla. Volt solo acepta cambios de Quartz por `selected`
   (simple) y `valuesChangeCommitted` (múltiple), y vuelve a escribir valor y etiqueta al cerrar. Filtrado local o manual
   en Volt; el filtro de Quartz no se usa (los resultados remotos nunca se filtran dos veces).
5. **Navigation Menu: patrón de divulgación de Quartz.** ng-primitives modela la barra como `menubar`/`menu`; Quartz
   implementa la navegación por divulgación de APG (`region` etiquetada por el disparador, enlaces reales en el orden de
   Tab, flechas entre ítems de primer nivel). Se adopta la semántica de Quartz y se documenta como diferencia; los enlaces
   siguen siendo anclas reales. Tres adaptaciones: el ítem enfoca su enlace cuando no tiene disparador (Quartz intentaba
   enfocar el elemento del ítem), el enlace de primer nivel delega las flechas en Quartz, y la lista quita el
   `aria-orientation` que Quartz escribe sin un rol que lo admita.
6. **Entrada requerida del ítem.** Quartz declara `qzNavigationMenuItem` como entrada requerida; AOT obliga a exponer una
   entrada requerida de un host directive, lo que haría obligatorio el `value` opcional de Volt. Una subclase interna
   (`VoltQuartzNavigationMenuItem`) la relaja y se provee con el token de Quartz; Angular exige exportarla, y queda en
   `contract-exceptions.json` como `addedExports` con su motivo.
7. **Excepciones reales y mínimas.** `NgpComboboxPortal` (reexport de ng-primitives), `container`/`scrollToOption`/
   `allOptions` del Combobox (portal y scroll virtual de ng-primitives) y `cooldown` del disparador de navegación. Una
   composición que los enlazara no se anunciaría para Quartz (ninguna lo hace).
8. **Alcance: el catálogo, no las 45 familias.** Las 9 familias restantes (Autofill, Date Picker, Drawer, File Upload,
   Input OTP, Popover, Range Slider, Toast, Toolbar) siguen solo con ng-primitives; ninguna composición las usa.

## Compatibilidad de API pública

Mismos selectores, entradas, modelos, salidas, clases y hooks que la entrada por defecto, verificado por el clasificador
(exports) y por el diferencial de DOM. Diferencias deliberadas y documentadas en `docs/headless-backends.md`
(«Known differences»): semántica de la barra de navegación, `disabled` nativo del disparador deshabilitado, `aria-disabled`
adicional en el pulgar y en la entrada del combobox deshabilitados, `aria-selected` del combobox simple sobre la opción
activa, `trigger [content]` solo plantilla, `wrap` sin efecto, y el rango vacío reparado del Progress. La entrada por
defecto no cambia.

## Workstreams

- [x] **A — Progress.** `lib/quartz/progress/`.
- [x] **B — Slider.** `lib/quartz/slider/`.
- [x] **C — Textarea.** `lib/quartz/textarea/` (adaptador nativo).
- [x] **D — Navigation Menu.** `lib/quartz/navigation-menu/`.
- [x] **E — Combobox.** `lib/quartz/combobox/`.
- [x] **F — Paridad y generación.** `quartz-api.ts`, excepciones, registro, manifest, backend-support, tablas.
- [x] **G — CLI, Recipes, MCP.** Pruebas a 63/63; rechazo previo a escritura probado con un registro marcado; capacidades
      `components.quartz-composition-coverage` y `cli.composition-quartz-coverage`.
- [x] **H — Documentación.** Este plan, README, SDD, plan 10, docs, AGENTS, CLI.md, CHANGELOG.

## Verificación

Resumen en «Registro de ejecución».

## Límites y pendientes

- **Quartz sigue siendo experimental.** Quartz 0.16.0 declara peers `@angular/*` ^21: con Angular 22, npm necesita
  `--legacy-peer-deps`. No se ha modificado ni publicado Quartz.
- **ng-primitives Slider con pasos decimales** puede derivar (`0.30000000000000004`); preexistente, fuera de alcance; la
  prueba de pasos decimales es solo de Quartz.
- **Revisión manual** con lector de pantalla, teclado real y zoom: **pendiente**. Las pruebas automáticas no sustituyen
  una evaluación manual de tecnologías de apoyo.
- Publicación bloqueada por Trusted Publishing (acción del propietario, `RELEASING.md`).

## Registro de ejecución

Local, macOS (Darwin 27.2), Playwright 1.65 (2026-12-01/02):

- `lint` 0 errores; `format:check`: 9 avisos en ficheros que esta rama no toca (heredados de `e35bf26`).
- `typecheck`, `typecheck:recipes`, `typecheck:storybook`, `check:generated`, `check:ai-docs`, `check:docs-completeness`,
  `check:contrast`, `check:dogfood`, `docs:content:check`, `check:storybook`, `check:examples`, `check:copied-source`
  (63 × 2 modos): pasan. `build`, `build:recipes`, `build:storybook`, `test:storybook`, `check:seo`,
  `check:ssr:recipes`, `test:e2e:recipes:ci`, `check:published`, `release:readiness` («nothing blocks»): pasan.
- `test:coverage`: 213 ficheros, 2643 pruebas en verde. Contrato de las cinco familias en ambos motores, diferencial de
  DOM (7 casos) y pruebas solo de Quartz (RTL, flechas entre enlaces y disparadores, `value`/`valueChange`, no finitos).
  CLI: 260.
- `check:consumer` (4d incluida): 63/63 composiciones con Quartz compiladas con `strictTemplates` en paquete y copia,
  idénticas a la fuente canónica, ambos starters con Quartz prerenderizados e hidratados; el rechazo previo a escritura se
  prueba con una familia fuera del catálogo (`autofill`) porque ninguna composición queda sin soporte.
- `check-quartz-consumer` **21.2.0** (instalación estricta) y **22.3.2** (`--legacy-peer-deps`; el hueco de peers de
  Quartz 0.16.0 se detecta y se imprime): 446 pruebas en Chromium, Firefox y WebKit, aislamiento correcto, delta de
  bundle Quartz − ng-primitives −32 kB gzip (paquete) y −35 kB (copia).
- `check:angular-compat` 21 y 22: pasan. `pack:lib` 363,5 kB (47 ficheros), `pack:cli` 369,6 kB (428), `pack:agent` 28,0 kB.
- `test:e2e:contracts`: 557 pasan; fallan solo `empty state › content, not a notification` en **WebKit local** (foco por
  Tab; componente que esta rama no toca; no reproducido en la base, **sin verificar** si es preexistente) y la prueba
  de «hover-then-dismiss» de Navigation Menu, marcada como defecto upstream de ng-primitives.

Hallazgos durante la ejecución, con prueba previa:

- **CLI, modo copia**: `<ng-content select="volt-progress-label">` no se renombraba, así que un Progress copiado perdía su
  etiqueta proyectada (barra sin nombre) en ambos motores. `transformContent` ahora renombra los `select` de proyección;
  `TRANSFORM_VERSION` 1 → 2.
- Quartz exige exponer la entrada requerida del ítem de navegación (ver decisión 6); AOT y el modo copia lo destaparon
  (la subclase usa `forwardRef`).
- **ng-primitives (sin cambiar)**: el `menubar` de su Navigation Menu contiene enlaces, no `menuitem` (axe
  `aria-required-children`); el fixture lo excluye y está documentado. En navegador, Escape no restaura la etiqueta del
  Combobox tras teclear (sí al salir con Tab).

No verificado / pendiente: revisión manual con lector de pantalla, teclado real y zoom; Actions de GitHub (el PR se
abre tras este registro); la publicación (Trusted Publishing, acción del propietario).
