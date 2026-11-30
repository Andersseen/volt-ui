# Plan 09 — CLI de composiciones y aplicaciones de inicio

**Estado:** implementado en `feat/composition-cli-application-scaffolding` (2026-11-30). **Prioridad:** P1.
**SHA de entrada:** `e2cae0ec737f4a9b01a764ad131fdf2f69518933` (merge de #264; `origin/main` no había avanzado).
**Entrega:** una iniciativa de tamaño minor, un PR. Sin publicar, sin desplegar, sin tocar la configuración de npm.

## Contexto verificado al empezar

| Paquete              | Fuente | npm `latest` (rev. 2026-11-30) |
| -------------------- | ------ | ------------------------------ |
| `@voltui/components` | 1.4.1  | 1.3.3                          |
| `@voltui/cli`        | 1.4.0  | 1.3.3                          |
| `@voltui/agent`      | 0.6.1  | 0.6.0                          |

El último `Release` de `main` (run 46023818181) sigue fallando en Trusted Publishing; nada de este plan lo toca. Los
cambios se pliegan en las versiones pendientes: CLI **minor** (ya pendiente como 1.4.0), componentes sin cambios de
fuente, agente **patch** (skills) en 0.6.1. No se sube ni se salta ningún número.

Tarball del CLI antes: 129 076 B empaquetado, 557 259 B descomprimido, 266 ficheros.

## Decisiones

1. **Un registro generado, dentro del tarball.** `scripts/generate-compositions.mjs`, que ya validaba el catálogo,
   escribe además `cli/composition-registry.json` (ids estables, carpeta, ficheros con SHA-256 de la fuente en modo
   paquete, componentes, paquetes npm, versión mínima de `@voltui/components` derivada de las capacidades, starters y
   sus composiciones). `prepare-package.js` copia las fuentes a `registry/compositions/` y falla ante metadatos
   obsoletos, ficheros ausentes, hash distinto, imports que un consumidor no tiene o un fichero que el transform de
   copia no admite. Las 63 composiciones no se duplican a mano en el repo: el tarball las copia de Recipes.
2. **Un solo transform.** El CLI no reimplementa `distribution.ts` ni `toConsumerSource`: `cli/lib/canonical.js`
   transpila el TypeScript canónico (en el repo, en memoria; en el tarball, a `registry/canonical/*.js` con las
   mismas opciones). La única regla nueva — un starter importa `../../<kind>/<carpeta>/` y el consumidor tiene
   `../<carpeta>/` — vive en `consumer-source.ts`, la usan web, CLI y comprobaciones.
3. **Rutas sin ambigüedad.** `--path` es la carpeta que recibe una subcarpeta por composición (por defecto `src/app`,
   como ya decían las instrucciones manuales); `--ui` la de componentes copiados (por defecto `src/app/ui`). Ambas
   deben resolverse (enlaces incluidos) dentro del mismo paquete; nada se adivina entre aplicaciones de un workspace.
   Un id desconocido nunca se lee como destino.
4. **Modo explícito o probado.** `--mode`; si no, el registro de procedencia; si no, la evidencia del proyecto
   (`@voltui/components` declarado sin copia → paquete; copia sin declaración → copia). Ambiguo → error que pide
   `--mode`.
5. **Infraestructura compartida.** `planAdd` gana `onDiffering: 'preserve'` (un componente personalizado se conserva
   y nunca se registra como referencia); `applyPlan` gana registros adicionales y la comprobación «el fichero cambió
   después de planificar»; `volt add` no cambia de comportamiento. Las dependencias usan `requiredDependencies`,
   `assessDependencies` e `installInvocation` existentes, una sola instalación.
6. **Procedencia separada.** `.volt-ui.json` rechaza campos desconocidos: ampliarlo haría que cualquier CLI anterior
   rechazara el proyecto. `.volt-compositions.json` (esquema 1) registra id, carpeta, modo, carpeta UI relativa,
   versión de CLI y del transform y hashes, sin rutas absolutas. `COMPOSITION_TRANSFORM_VERSION` = 1.
7. **Comandos.** `volt composition list|info|add|diff` y `volt starter list|info|add|diff`, sobre el parser y los
   códigos de salida existentes (diff: 0/1/2). Sin conflicto con `init`, `add`, `list`, `diff`.
8. **Starters como planos.** `apps/recipes/src/app/starters/{admin-starter,website-starter}/`: sus imports _son_ el
   plano (el generador deriva la lista de composiciones). Nunca editan rutas, `app.config.ts`, arranque, estilos o
   servicios del consumidor; exportan rutas y un proveedor de tema y la integración queda documentada.
9. **Quartz fuera.** Las composiciones importan el punto de entrada por defecto; no hay evidencia de consumidor con
   Quartz, así que el CLI rechaza una carpeta UI o un `volt.json` en Quartz en vez de mezclar motores.
10. **MCP aditivo.** `find_compositions` añade `install.cli` (capacidad, comandos, alternativa manual) y starters;
    un generador nuevo y acotado, `generate_composition_command`, porque el esquema de `generate_cli_command` está
    tipado por componentes. Capacidades nuevas: `cli.composition`, `cli.starter` (1.4.0) y
    `agent.composition-guidance` (0.6.1), con sondas que `check:published` exige que fallen hoy contra npm.

## Workstreams

- [x] **A — Registro empaquetado.** Generador, empaquetado, transform canónico, verificación por hash.
- [x] **B — Comandos.** Descubrimiento con filtros y JSON estable, `info`, `add` con todas las opciones, sugerencias.
- [x] **B.3 — Componentes personalizados.** Ausente / idéntico / restaurable / personalizado (exports comprobados,
      siguiendo re-exports) / incompleto (bloquea) / Quartz (bloquea).
- [x] **B.4 — Dependencias.** Derivadas de lo escrito; una instalación; fallo del gestor informado sin prometer
      rollback de lockfiles.
- [x] **C — Plan único, seguridad, procedencia, diff.**
- [x] **D — Starters.** Admin (shell con sidebar adaptable, menú de tema y de cuenta, resumen con
      carga/vacío/error y diálogo, tabla de facturas, ajustes) y sitio de producto (navegación, hero, logos,
      funciones, precios, FAQ, registro, pie). Tema: paletas, estilos, modo oscuro y export de Theme Studio.
- [x] **E — Recipes.** Panel «Instalar con el CLI» en cada composición (modo, destino, seguimiento, aviso de
      disponibilidad); `/starters` con vista previa real (las rutas hijas del admin son rutas de verdad, `noindex`);
      SEO, sitemap, cabecera; textos en en/es/uk vía Glossa.
- [x] **F — MCP, skills, prompt, instalador** (el bloque de reglas sale de los digests).
- [x] **G — Validación de consumidor** (`check:consumer` 4b y 4c; `check:published` compila también los starters).
- [x] **Seguimiento plan 08** — Firefox: reproducido, sin arreglo compatible (abajo).

## Criterios de aceptación y evidencia

| #   | Criterio                                    | Evidencia                                                                                                                                                                                        |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | El tarball contiene el registro verificado  | `prepare-package.js` (falla ante obsoleto/ausente/hash); tarball 326 544 B, 350 ficheros                                                                                                         |
| 2   | Descubrimiento sin red                      | `check:consumer` 4b: `list --json` (63 + 2) e `info` con red bloqueada en el proceso del CLI                                                                                                     |
| 3   | Instalación en ambos modos                  | 4b: las 63 en paquete y copia, iguales byte a byte a lo que muestran las páginas; compilan con `strictTemplates`                                                                                 |
| 4   | Componentes y ficheros de soporte incluidos | ídem (p. ej. `contact-map.data.ts`); tests de CLI                                                                                                                                                |
| 5   | Destinos personalizados                     | 4b: `--path=custom/app/features --ui=custom/shared/ui` compila; test unitario de imports                                                                                                         |
| 6   | Componentes personalizados conservados      | tests de CLI; 4c: Button personalizado intacto tras reinstalar el starter                                                                                                                        |
| 7   | Plan, conflictos y rollback                 | `cli/tests/composition.spec.js` (26 casos: traversal, enlaces, no-fichero, colisión, registro corrupto, fallo a mitad, fallo del registro, cambio tras planificar, gestor de paquetes que falla) |
| 8   | Procedencia y diff                          | tests; 4b (diff tracked/unchanged); 4c (`starter diff` → `local-changed`, árbol intacto)                                                                                                         |
| 9   | Starters implementados                      | Recipes `/starters`; tests de componente                                                                                                                                                         |
| 10  | Starters en consumidores aislados           | 4c en Angular 21.2.0 y 22.3.0: ambos modos, rutas prerenderizadas con anotaciones de hidratación                                                                                                 |
| 11  | Temas de Theme Studio                       | 4c: `acme.css` + `voltCustomColor('acme')` vía `provideAdminStarterTheme`; navegador: paleta, menú de tema, oscuro                                                                               |
| 12  | Recipes sin perder la copia manual          | panel CLI encima del código; tests de showcase                                                                                                                                                   |
| 13  | MCP y agente versionados                    | `mcp-consumer.spec.ts`; `check:ai-docs`                                                                                                                                                          |
| 14  | Alternativas publicadas siguen funcionando  | `check:published` (ver verificación)                                                                                                                                                             |
| 15  | Checks locales y Actions                    | ver verificación                                                                                                                                                                                 |
| 16  | Limitaciones documentadas                   | abajo                                                                                                                                                                                            |

## Verificación

Local, macOS (Darwin 27.2), Node 22.23.1, Playwright 1.65.1:

- `lint` 0 errores (7 avisos preexistentes); `format:check`: 14 fallos, todos presentes en `e2cae0e`.
- `typecheck`, `typecheck:recipes`, `typecheck:storybook`, `check:generated`, `check:ai-docs`,
  `check:docs-completeness`, `check:contrast`, `check:dogfood`, `docs:content:check`, `check:storybook`: pasan.
- `test:coverage`: 207 ficheros, 2458 pruebas (4 omitidas preexistentes). CLI: 248 (26 nuevas). MCP: 59.
- `check:examples`, `check:copied-source` (63 × 2 modos), `pack:lib|cli|agent`, `release:readiness` («nothing blocks»).
- `check:published` contra npm `latest`: las 6 capacidades nuevas o afectadas, «no publicadas»; 97/97 comandos; 65/65
  composiciones y starters compilan en ambos modos contra 1.3.3.
- `check:consumer` Angular **21.2.0** y **22.3.0**: completo (4b, 4c, navegador). Starters en 21.2.0 también en
  Firefox y WebKit: 54/54.
- `check-angular-compat` 21 y 22; `check-quartz-consumer` 21.2.0 (374).
- Contratos: Chromium + Firefox 377. WebKit 180/181: el fallo local conocido de macOS (`polish.spec.ts`, orden de
  tabulación del estado vacío), presente en `main` y en un fichero que esta rama no toca.
- `test:e2e:consumer` 26, `test:e2e:consumer-cli` 22.
- Recipes: build, SSR 83/83, SEO, e2e 300 (nuevo `starters.spec.ts`, 12/12 en Chromium y Firefox).
- Docs: build, e2e 92 (255 omitidos por sus condiciones de entorno, como en el modo `preview` de CI), SSR 61/61,
  SEO, redirecciones heredadas 65.
- Storybook: build y smoke 29.
- GitHub Actions: la primera ejecución detectó `mcp/content.generated.ts` obsoleto (corregido); resultado final en
  el PR #265.

## Límites y pendientes

- **Firefox, botón de tres o más líneas** (plan 08). Reproducido con una sonda mínima: Chromium y WebKit hacen crecer
  `min-height: fit-content` (también `min-content`/`max-content`) a 89,5 px; Firefox ignora todas esas palabras clave
  (también `-moz-fit-content`) y deja 40 px en flex, grid y bloque. La única alternativa (`height: auto` +
  `min-height`) cambia el contrato «un `h-*` del consumidor sustituye la altura» (`tailwind-merge` no considera en
  conflicto `h-*` y `min-h-*`), así que no se aplica. Dos líneas caben en todos los motores.
- **Revisión manual** con teclado real, zoom del navegador y lector de pantalla: **pendiente**. El entorno de este
  agente no tiene lector de pantalla ni un usuario; las pruebas de teclado de Playwright no son evaluación manual de
  tecnologías de apoyo.
- `--install` no deshace lo que haga el gestor de paquetes (lockfile, `node_modules`); se informa y se da el comando.
- Las comprobaciones de compatibilidad de un componente personalizado son de exports, no de comportamiento.
- Composiciones y starters solo con el motor ng-primitives.
- Publicación bloqueada por Trusted Publishing (acción del propietario, `RELEASING.md`); hasta entonces la web muestra
  el aviso de versión junto al comando y conserva la copia manual.
