# Plan 14 — Integridad del consumidor, paridad de Form Field y fidelidad de releases

**Estado:** implementado en `feat/consumer-integrity-release-fidelity` (2026-12-03). Entrada: `68cca2c` (merge de
#280). AT manual pendiente.
**Semver:** `@voltui/components` minor y `@voltui/cli` minor en `[Unreleased]`; `@voltui/agent` sin cambios. Sin subir
manifiestos, publicar ni desplegar.

## Entrada

#280 se fusionó con 6 checks de SSR y Recipes aún en curso y la CI de `main` en cola. El propietario autorizó empezar
y corregir aquí lo que fallara.

## Antes y después

| Caso                                              | Antes                           | Después                             |
| ------------------------------------------------- | ------------------------------- | ----------------------------------- |
| Paquete + copia en una app                        | `volt-input-1` dos veces        | `volt-input-1` y `ui-input-1`       |
| Combobox, Radio, Table Caption, diálogo Quartz    | contadores de módulo o de realm | `VoltIdSource`, por aplicación      |
| Quartz Radio / Slider / Range / Combobox en campo | sin conectar                    | conectados                          |
| ng-primitives Slider y Range en campo             | nombraba el host, no el thumb   | nombra los thumbs                   |
| Clic en etiqueta de Radio / Combobox              | sin foco / abría la lista       | foco sin seleccionar ni abrir       |
| Tarballs de componentes y CLI                     | sin `LICENSE`                   | con `LICENSE`                       |
| MCP desplegado                                    | publicado 1.3.3 / 1.3.3 / 0.6.0 | el workflow lo detecta y relanza CI |

Excepción documentada: `uniqueId` sigue exportado en `volt-ids.ts`, sin uso, para que compile una copia antigua.

`LICENSE` en componentes: ng-packagr no admite assets fuera del paquete, así que `packages/volt/LICENSE` es un enlace
simbólico al de la raíz.

## Matriz de Form Field (ambos motores)

| Control      | Elemento nombrado             | Clic en etiqueta                  |
| ------------ | ----------------------------- | --------------------------------- |
| Radio Group  | `radiogroup`                  | foco en un radio, sin seleccionar |
| Slider       | thumb                         | foco, valor intacto               |
| Range Slider | dos thumbs, nombres distintos | foco en el bajo                   |
| Combobox     | input                         | foco, lista cerrada               |

## Evidencia local

- `check-quartz-consumer` 21.2.0 (estricto) y 22.3.2 (`--legacy-peer-deps`): 598 pasan, 8 omitidas, en Chromium,
  Firefox y WebKit; paquete, copia y mixto, con ambos motores.
- `remaining.spec.ts` (plan 12) no estaba en `testMatch` y nunca había corrido. Ahora corre; sus localizadores de OTP y
  la apertura del drawer (WebKit no enfoca botones con clic) eran incorrectos.
- `check:consumer --angular=21.2.0` y `--angular=22` (22.3.2): en verde.
- `test:coverage`: 222 archivos, 2904 pasan, 5 omitidas. Líneas 79,83 %, ramas 58,71 %.
- `lint`, `typecheck`, `check:generated`, `check:ai-docs`, `check:licenses`, `check:published`, SSR, SEO, ejemplos,
  fuente copiada, tarballs y Storybook en verde.
- `test:e2e:recipes` (464 pasan) y `test:e2e:consumer` (26 pasan): en verde.
- `release:readiness`: `bump-required` en componentes y CLI (esperado: hay `[Unreleased]` y no se suben versiones);
  agent, `none`.

## Fallos locales en archivos que este plan no toca

- `test:e2e:contracts`, WebKit en macOS: "empty state … actions in tab order" falla 3 de 3, porque Safari no llega a
  botones con Tab y ese test no tiene la omisión `TAB_SKIPS_BUTTONS`. Las tres marcas del menú de navegación son el
  `test.fail` del defecto upstream ya documentado.
- `test:e2e`, Firefox: dos casos de `i18n.spec.ts` (`toHaveURL`) y uno de `theme-studio.spec.ts`
  (`clipboard-read` no existe en Firefox). 180 pasan.
- No se han ejecutado sobre `main` para compararlos.

## CI de `main` en la entrada

La ejecución 47136351980 (`68cca2c`) falló en los shards 2/4 y 4/4 de Recipes por tiempos de espera de navegación, con
duraciones de 25–40 min. El mismo árbol pasó en el PR #280 (47133780908) en unos 10 min: se clasifica como
infraestructura. No se relanzó, porque en verde desplegaría producción.

## Contratos añadidos

`testing/form-field-composite-contract.ts` (nombres, descripciones, clic, estado de Forms, una sola escritura por
cambio, `ngModel`), `testing/form-field-ssr-contract.ts`, `ngp-and-quartz-dialog-ids.spec.ts` (diálogos apilados e id
explícito) y `e2e/quartz-consumer/mixed.spec.ts`.

## Impacto en el bundle

No se ha medido por separado.

## Quartz y Angular 22

`@quartz-headless/{core,primitives}` 0.16.0 es la última versión publicada (comprobado el 2026-12-03) y declara
`@angular/*` `^21.0.0`. Bloqueo upstream: hace falta una versión que admita `^22`. No se amplían rangos.

## Limitaciones y trabajo siguiente

- ids `ngp-*` (backend por defecto): contador de realm de ng-primitives, no sustituible; varían entre peticiones SSR.
- `aria-label` en `volt-input-otp` se queda en el host; el input se llama "One-time password". Para otro plan.
- Combobox Quartz en modo `manual`: con la segunda opción resaltada, Enter confirma a veces la primera. El test
  "selects from supplied results with the keyboard" falla de forma intermitente también en `main` (1 de 8). Para otro
  plan; el test no se ha relajado.
- Archivos con avisos de Prettier previos a este plan.
- Lector de pantalla (filas 19–27 del checklist): NOT TESTED.
