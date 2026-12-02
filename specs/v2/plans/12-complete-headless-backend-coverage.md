# Plan 12 — Cobertura Quartz completa: las 45 familias

**Estado:** implementado en `feat/quartz-complete-backend-coverage` (2026-12-02). **Prioridad:** P2.
**SHA de entrada:** `5ce2d26` (merge de #267, `main`).
**Entrega:** una iniciativa de tamaño minor, un PR. Sin publicar, sin desplegar, sin tocar la configuración de npm.

## Contexto

Al empezar (generado): 45 familias — 25 con implementación Quartz, 11 compartidas, 9 solo ng-primitives; 63/63
composiciones y 2/2 starters ya compatibles con Quartz. Objetivo: 45/45, es decir, ninguna familia «solo ng-primitives».

Las versiones pendientes (componentes 1.4.1, CLI 1.4.0) absorben el trabajo como minor aditivo. El agente (0.6.1) no
cambia de fuente. Quartz `@quartz-headless/{core,primitives}` **0.16.0**, la última publicada; peers `@angular/*` `^21`,
por lo que Angular 22 necesita `--legacy-peer-deps` en el consumidor. No se modifica Quartz upstream, no se importan
los adaptadores de Forms de Quartz (Volt conserva su `ControlValueAccessor`) y no hay tercer motor.

## Las nueve familias

| Familia                | Cómo se resuelve en Quartz 0.16.0                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toolbar                | `ToolbarDirective` + `ToolbarItemDirective` como host directives; `data-orientation`, `disabled` nativo.                                                             |
| Autofill               | `AutofillDirective`; `data-autofill` desde `autofilled()`; los keyframes se inyectan con `addVoltStyle` (SSR-safe, nonce de CSP).                                    |
| Range Slider           | `RangeSliderDirective`; `low`/`high` de Volt se reflejan en Quartz; `lowChange`/`highChange` solo al confirmar; geometría inline desde `lowPercent`/`highPercent`.   |
| Input OTP              | `qz-input-otp` (es un componente, no un host directive) con las celdas de Volt pintadas aparte; el patrón se compila con `RegExp` y cae a `[0-9]` con aviso en dev.  |
| File Upload / Dropzone | `input[type=file] qzFileUpload` oculto y propio; `FileList` real vía `DataTransfer` o `null` (nunca un array con cast). El dropzone valida el soltado por su cuenta. |
| Drawer                 | Sobre `DrawerService` de Quartz, a través del `VoltDialogService` (misma infraestructura de diálogo, `surface: 'drawer'`); cuatro lados físicos.                     |
| Popover                | `PopoverTriggerDirective` + `PopoverDirective`; la geometría de la flecha va como variables CSS en el panel.                                                         |
| Toast                  | `ToastService` de Quartz solo para estado, temporizadores y cola; Volt pinta el contenedor (`role=status`, una región por posición) y mantiene mensajes/contenidos.  |
| Date Picker / Range    | `DatePickerDirective` / `DateRangePickerDirective`; directivas de render propias (`*voltDatePickerRowRender`/`CellRender`); botón de día nativo dentro del wrapper.  |

## Limitaciones reales (todas en `contract-exceptions.json`, con razón)

- **Toast:** sin gesto de deslizar para descartar; al pasar `maxToasts` se descarta el más antiguo; sin animación de salida.
- **Autofill:** Quartz solo emite transiciones reales; ng-primitives emite además un `false` inicial.
- **Input OTP:** `complete` se deduplica en Quartz.
- **Date Picker:** Quartz rechaza rangos que contienen días bloqueados, emite fechas a las 12:00 y no acota `focusedDate` a min/max.
  Las directivas de render difieren por motor (se registran como `omittedExports`/`addedExports`).
- **Drawer:** `data-side` se escribe tras el render.
- **Popover:** `arrowSize` (8) y `arrowPadding` (4) son fijos.

## Verificación

- Contratos compartidos, ejecutados contra ambos motores: `testing/controls-contract.ts` (Toolbar, Autofill, Range Slider,
  Input OTP — 62 tests), `testing/overlays-contract.ts` (Drawer, Popover, Toast — 24) y `testing/dates-contract.ts`
  (Date Picker, Date Range Picker, File Upload — 22).
- Biblioteca completa: 88 archivos, 1307 tests, 4 omitidos.
- Matriz generada: 45 familias — 34 Quartz, 11 compartidas, 0 solo ng-primitives.
- Consumidor empaquetado: `scripts/check-quartz-consumer.mjs` instala las nueve familias en los cuatro builds (paquete y copia CLI,
  ambos motores) y `e2e/quartz-consumer/remaining.spec.ts` las ejercita en Chromium, Firefox y WebKit.

## Registro de ejecución

| Fecha      | Qué                                                                                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-02 | Implementación de las nueve familias; clasificador y `contract-exceptions.json`; contratos compartidos; regenerados manifest, composiciones, API, skills, MCP. |
| 2026-12-02 | Lint sin errores; typecheck; 1307 tests de la biblioteca; `check:generated` y `check:ai-docs` limpios.                                                         |

## Hallazgos durante la ejecución

- **Contraste (heredado en ng-primitives, también en Quartz):** los días de otro mes del Date Picker usaban `opacity-50`
  sobre `text-muted-foreground`; axe lo marca (`color-contrast`, serio) en ambos motores. Se quita `opacity-50` de
  ambas implementaciones; el color atenuado de `muted-foreground` se mantiene.
- **CLI, copia:** `volt-styles.ts` (helper compartido del Autofill Quartz) faltaba en `SHARED_LIB_FILES`; la copia de
  Quartz no compilaba hasta registrarlo. Lo destapó el consumidor empaquetado.
- **Tests del CLI:** ninguna familia queda «solo ng-primitives», así que los caminos de rechazo previo a escritura se prueban
  con un registro sintético (`cli/tests/helpers/unsupported-cli.js`) y `check:consumer` comprueba que las nueve nuevas se aceptan.
- **`VoltDatePickerFirstDayOfWeek`:** se declara como alias en el archivo por defecto para que el generador de nombres
  siga viéndolo como export del paquete; el tipo vive en un archivo sin motor que comparte la entrada Quartz.
- Consumidor: Angular 21.2.0 (instalación estricta) y 22.3.2 (`--legacy-peer-deps`, hueco de peers de Quartz 0.16.0):
  446 pruebas de navegador en Chromium, Firefox y WebKit; sin fugas entre motores. Bundle de la app del arnés:
  Quartz 283,6 kB gzip frente a 315,3 kB de ng-primitives (paquete), 285,0 frente a 318,4 kB (copia).

## Clasificación de los problemas conocidos del plan 11

Reproducidos contra el SHA de entrada `5ce2d26` en un `git worktree` aparte (`build:lib` + el mismo spec):

| Problema                                                                                                  | Resultado en `5ce2d26`                                                                                                                              | Clasificación                                        |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `empty state › content, not a notification` en WebKit local (`e2e/contracts/polish.spec.ts:387`)          | Falla igual                                                                                                                                         | **Heredado** (el componente no se toca en este plan) |
| Navigation Menu «hover-then-dismiss» (`catalog.spec.ts:224`)                                              | Marcado como defecto upstream de ng-primitives; pasa o falla entre ejecuciones (falló una vez en `check:angular-compat 22` y pasó en la repetición) | **Heredado**, intermitente                           |
| `quartz combobox › remote results › selects from supplied results with the keyboard` en la suite completa | Falló una vez bajo carga; 3/3 en solitario en la rama y 3/3 en `5ce2d26`                                                                            | **Intermitente**, no introducido por este plan       |

Introducidos y corregidos por este plan: contraste de los días de otro mes del Date Picker; `volt-styles.ts` ausente de `SHARED_LIB_FILES`.

## Verificación local (2026-12-02)

`lint`, `typecheck`, `build`, `build:recipes`: verdes. `test:run`: 2750 pasan (1 intermitente, arriba). `test:e2e:contracts`: 557 pasan,
1 fallo heredado. `check:angular-compat` 21 y 22: verdes. `check:consumer` y `check-quartz-consumer` (21.2.0 y 22.3.2): verdes, 446 pruebas
de navegador. `check:ssr` y `check:seo` dependen del catálogo remoto de Glossa, que devolvió HTTP 500 desde esta máquina: se verifican en CI.
Paquetes: components 418,8 kB (47 ficheros), CLI 390,3 kB (475), agente 14 ficheros.

## Preguntas abiertas

- Revisión manual con lector de pantalla, teclado real y zoom de las nueve familias: pendiente.
- Traducciones Glossa: los servidores `glossa` y `volt-ui` MCP fallan con `DEPTH_ZERO_SELF_SIGNED_CERT` en esta sesión; ninguna familia nueva añade copy del sitio todavía.
