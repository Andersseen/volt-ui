# Plan 10 — Quartz para composiciones y aplicaciones de inicio

**Estado:** implementado en `feat/quartz-composition-starter-support` (2026-11-30). **Prioridad:** P2.
**SHA de entrada:** `8c2ddaf17761151a97427b593d9bef170ede9df5` (merge de #265; `origin/main` no había avanzado).
CI de `main` en esa base: run 46395468091, todo en verde. El `Release` posterior (46399293623) falla en Trusted
Publishing, el bloqueo conocido de `RELEASING.md`; nada de este plan lo toca.
**Entrega:** una iniciativa de tamaño minor, un PR. Sin publicar, sin desplegar, sin tocar la configuración de npm.

## Contexto verificado al empezar

| Paquete              | Fuente | npm `latest` (rev. 2026-11-30) |
| -------------------- | ------ | ------------------------------ |
| `@voltui/components` | 1.4.1  | 1.3.3                          |
| `@voltui/cli`        | 1.4.0  | 1.3.3                          |
| `@voltui/agent`      | 0.6.1  | 0.6.0                          |

Las versiones pendientes siguen sin publicar, así que el trabajo se pliega en ellas: componentes **minor** (exports
Quartz aditivos, en 1.4.1), CLI **minor** (`--base` en composiciones y starters, en 1.4.0), agente **patch** (skill de
distribución, en 0.6.1). No se sube ni se salta ningún número.

Matriz de backends al empezar: 9 familias con Quartz (Accordion, Checkbox, Listbox, Radio, Select, Switch, Tabs,
Toggle, ToggleGroup); las composiciones y los starters rechazaban Quartz.

## Clasificación de las 23 familias de los starters

| Familia                                                   | Antes                                                          | Después                                                                                                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| alert, badge, card, empty-state, skeleton, spinner, theme | sin motor                                                      | compartida (una fuente, reexportada por `quartz-api.ts`)                                                                                  |
| table                                                     | `ng-primitives/utils` (`uniqueId`)                             | compartida: el mismo algoritmo en `volt-ids.ts`                                                                                           |
| separator, breadcrumbs                                    | directivas ng-primitives que solo escriben atributos estáticos | compartidas: los mismos atributos escritos por Volt                                                                                       |
| accordion, select, switch                                 | implementación Quartz                                          | reutilizada (Select añade `VoltNativeSelect`)                                                                                             |
| meter, pagination, tooltip, dropdown-menu, dialog         | ng-primitives                                                  | implementación Quartz sobre sus primitivas (`Meter`, `Pagination`, `Tooltip`, `Menu*`, `DialogService`)                                   |
| button, search, avatar                                    | ng-primitives                                                  | implementación Quartz sin primitiva de Quartz (no existe o no admite la composición de Volt)                                              |
| form-field, input                                         | ng-primitives                                                  | registro propio de Volt: el form field de Quartz usa content queries que no ven las partes renderizadas dentro de los componentes de Volt |
| sidebar                                                   | sin motor, pero importa Tooltip                                | el layout se comparte; solo `volt-sidebar-item` tiene versión Quartz                                                                      |

## Decisiones

1. **Una clasificación, derivada del código.** `cli/lib/backend-support.js` decide por familia lo que importa de forma
   transitiva (ficheros propios, helpers de la raíz de `lib`, otras familias) y nunca por el nombre. Todo lo demás se
   genera: manifest del CLI, registro de composiciones, `backend-support.generated.ts`, las tablas de
   `docs/headless-backends.md` y `COMPONENT_STATUS.md`, Recipes y el MCP. La generación falla si un punto de entrada
   contradice la clasificación o si una diferencia de exports no está en `lib/quartz/contract-exceptions.json` (con su
   motivo; una excepción obsoleta también falla).
2. **Neutralizar solo lo que no tiene comportamiento headless.** Table, Separator y Breadcrumbs pasan a ser compartidas
   en ambos puntos de entrada porque ng-primitives solo aportaba atributos estáticos; se comprobó que el conjunto de
   atributos renderizados es idéntico al anterior. Button, el componente más usado, no se toca en la entrada principal:
   la versión Quartz es aparte y el diferencial de DOM impide que diverjan.
3. **Hooks de interacción de Volt.** `injectVoltInteractions` (con `FocusMonitor` de `@angular/cdk`, que ya es peer)
   escribe `data-hover` / `data-press` / `data-focus-visible` con las reglas de ng-primitives. Lo usan el Button Quartz,
   los enlaces de Breadcrumbs (para no perder esos hooks al quitar `NgpBreadcrumbLink`), los ítems de menú, la búsqueda y
   el select nativo Quartz. Por eso `data-hover` deja de ser un marcador de ng-primitives en `check-quartz-consumer`.
4. **La entrada Quartz es completa.** Una aplicación Quartz importa todo desde `@voltui/components/quartz`; las familias
   sin motor se compilan en esa entrada desde la misma fuente. No se reexportan desde `@voltui/components`, porque eso
   cargaría ng-primitives en desarrollo y en SSR.
5. **No inventar primitivas.** Donde Quartz 0.16 no cubre el contrato se dice: Tooltip y Dropdown Menu no trasladan las
   opciones sin equivalente (fallan en compilación, no se ignoran) y `volt-tooltip-arrow` no tiene versión Quartz; el rol
   del diálogo está en el panel de Quartz; las APIs de bajo nivel de ng-primitives no se reexportan.
6. **Composiciones por cierre completo.** Una composición admite Quartz solo si lo admiten sus componentes, sus
   composiciones anidadas y cada nombre que importa. El paquete Quartz es `forBackend(toConsumerSource(raw), 'quartz')`,
   en el transform canónico; el modo copia no cambia (la carpeta `ui` lleva el motor).
7. **`--base` independiente de `--mode`.** Rechazo antes de escribir, sin mezcla de motores (carpeta UI, `volt.json`,
   registro), `"backend"` en `.volt-compositions.json` solo si no es el de por defecto (los registros existentes no
   cambian), diff contra la referencia del backend registrado y nunca reescritura para cambiar de motor.
8. **Consumidor Quartz aparte.** `check:consumer` 4d usa otro proyecto: un `--base=quartz` en modo copia registra el
   backend en `volt.json`, y eso no debe alterar las fases del backend por defecto.

## Workstreams

- [x] **A — Modelo de capacidades.** Clasificación, excepciones, compatibilidad de composiciones y starters generada.
- [x] **B — Componentes Quartz.** 11 familias nuevas + Native Select; contrato compartido y diferencial de DOM.
- [x] **C — Distribución del paquete.** `quartz-api.ts` completa; aislamiento comprobado en el FESM y en los bundles.
- [x] **D — CLI.** `--base` en `composition` y `starter` (list, info, add, diff), procedencia y seguridad.
- [x] **E — Starters.** Ambos con Quartz en ambos modos, mismas rutas y proveedores de tema.
- [x] **F — Recipes, docs, MCP.** Panel con backend, páginas de starters, textos en en/es/uk (Glossa), MCP, skills.
- [x] **G — Consumidor.** Fase 4d de `check:consumer`; regresión del backend por defecto.

## Criterios de aceptación y evidencia

| #   | Criterio                                             | Evidencia                                                                                |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | Cada dependencia de los starters clasificada         | Tabla generada (45 familias)                                                             |
| 2   | Compatibilidad generada y verificada                 | `check:generated` (manifest, composiciones, backend-support)                             |
| 3   | Ambos starters con Quartz en modo paquete            | `check:consumer` 4d                                                                      |
| 4   | Ambos starters con Quartz en modo copia              | `check:consumer` 4d                                                                      |
| 5   | Las 11 composiciones de los starters admiten Quartz  | 4d (assert explícito) y `cli/tests/composition.spec.js`                                  |
| 6   | Otras composiciones compatibles anunciadas           | 55 de 63 (más los 2 starters), todas instaladas y compiladas en 4d                       |
| 7   | Combinaciones no soportadas fallan antes de escribir | tests de CLI; 4d (árbol idéntico)                                                        |
| 8   | Paridad de API y comportamiento                      | `ngp-and-quartz-application.spec.ts`, `backend-parity-application.spec.ts`, clasificador |
| 9   | Theme Studio en ambos backends                       | 4d: paleta `acme` prerenderizada; e2e de starters                                        |
| 10  | SSR e hidratación                                    | 4d: rutas prerenderizadas con `ngh=`, sin ids de contador de Quartz                      |
| 11  | Angular 21.2 y la ruta documentada de Angular 22     | ver verificación                                                                         |
| 12  | ng-primitives sin cambios                            | suite completa, 4b/4c, contratos                                                         |
| 13  | MCP y agente conocen los backends                    | `mcp-consumer.spec.ts`; `check:ai-docs`                                                  |
| 14  | Documentación distingue experimental y soportado     | `docs/headless-backends.md`, CLI.md, páginas                                             |
| 15  | Checks locales y Actions                             | ver verificación                                                                         |
| 16  | Límites registrados                                  | abajo                                                                                    |

## Verificación

Local, macOS (Darwin 27.2), Node 22.23.1, Playwright 1.65.1 (2026-11-30):

- `lint` 0 errores; `format:check`: 9 avisos, todos en ficheros que esta rama no toca (heredados de `8c2ddaf`).
- `typecheck`, `typecheck:recipes`, `check:generated` (incluye `generate:backend-support`), `check:ai-docs`,
  `check:docs-completeness`, `check:contrast`, `check:dogfood`, `docs:content:check`, `check:storybook`: pasan.
- `test:run`: 209 ficheros, 2524 pruebas en verde tras regenerar la referencia de API. Contrato de aplicación en ambos
  motores: 52; diferencial de DOM: 9; CLI: 304 (clasificador, backends, composiciones con `--base`).
- `check:examples` y `check:copied-source` (63 × 2 modos): pasan. `build:recipes`: pasa.
- `check:consumer` **Angular 21.2.0** (instalación Quartz estricta) y **22.3.0** (`--legacy-peer-deps`, detectado y
  registrado): completo. Fase 4d: 55 composiciones Quartz instaladas por el CLI empaquetado e idénticas a la fuente
  canónica en ambos modos, compiladas con `strictTemplates`; una no soportada rechazada sin escribir; ambos starters con
  `--base=quartz` en ambos modos, prerenderizados con hidratación y la paleta de Theme Studio, sin ids de contador de
  Quartz en el HTML del servidor, sin código de ng-primitives en sus bundles; e2e de starters 36/36 (por defecto y
  Quartz, paquete y copia, Chromium).
- La primera ejecución de 4d encontró dos fallos reales, corregidos con prueba previa: `[context]` de `voltTooltip` en
  tres composiciones (ahora se traslada como signal y el generador rechaza cualquier input no trasladado) y el panel del
  diálogo Quartz sin caja (oculto para Playwright).
- `check-quartz-consumer 21.2.0`: 374 en Chromium, Firefox y WebKit; aislamiento correcto. Delta de bundle Quartz −
  ng-primitives para las nueve familias originales: −31,3 kB gzip (paquete), −31,9 kB (copia CLI).
- `pack:lib|cli|agent`: componentes 326,5 kB (47 ficheros), CLI 359,7 kB (406; antes 326,5 kB), agente 28,0 kB.
  `release:readiness`: «nothing blocks».
- Navegador real (Chromium) sobre Recipes: selector de backend por teclado, comando con `--base=quartz`, aviso de
  disponibilidad, bloqueo explicado en `recipes/async-search`, textos en es/uk, modo oscuro, sin errores de consola.
- GitHub Actions sobre `2c01126`: CI (46490757292) y Contract Evidence (46490757142) en verde, 37 checks; los 3 deploys se omiten en un PR.

Incidente: el disco externo del repositorio se desconectó durante la sesión; el último commit quedó a medias (lock) y el
árbol volvió a la base. Se recuperó desde el reflog (`8469ec6`, objetos íntegros, `git fsck` limpio) sin pérdida.

## Límites y pendientes

- **Quartz sigue siendo experimental.** Quartz 0.16.0 declara peers `@angular/*` ^21: con Angular 22, npm necesita
  `--legacy-peer-deps` hasta que Quartz amplíe sus rangos. No se ha modificado ni publicado Quartz.
- **Diferencias documentadas:** rol y nombre del diálogo en el panel de Quartz; opciones de Tooltip y Dropdown Menu sin
  equivalente; sin `volt-tooltip-arrow`; el primer fotograma de un popup sin posicionar (comportamiento de Quartz 0.16).
- **Form field:** Select, Switch y Checkbox de Quartz no se registran en el form field de Quartz (Input y Native Select
  sí); los starters los nombran con `htmlFor`.
- **Bloqueadas con Quartz:** Progress, Slider, Textarea, Navigation Menu y Combobox, y las 8 composiciones que los usan
  (corregido: la primera versión de este registro decía 6; el registro generado siempre listó 8 — `blocks/hero-split`,
  `blocks/hero-product`, `layouts/analytics`, `blocks/playground`, `blocks/contact`, `blocks/contact-map`,
  `layouts/top-nav`, `recipes/async-search`). Resuelto en el plan 11 (`11-quartz-composition-coverage.md`).
- **Revisión manual** con lector de pantalla, teclado real y zoom: **pendiente**; las pruebas de Playwright no son una
  evaluación manual de tecnologías de apoyo.
- Publicación bloqueada por Trusted Publishing (acción del propietario, `RELEASING.md`).
