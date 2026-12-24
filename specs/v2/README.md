# Volt UI después de v1: utilidad sin convertirse en plataforma

**Fecha:** 2026-09-07 · **Base revisada:** `35e6816`, paquetes `1.0.1`.
**Estado (2026-11-26):** los seis planes están ejecutados. 01 A/B en #249; 01 C, 02 y 03 en #260
(`feat/consumer-distribution-dx`, merge `4526886`); 04, 05 y 06 en `feat/consumer-lifecycle-reliability`
(una sola iniciativa minor, PR #261, merge `494b0fc`). El plan 07 (adopción y fidelidad de releases) se ejecutó en
`feat/consumer-adoption-release-fidelity` y reconcilió el estado del plan 04. El plan 08 (autoría de temas y
sistemas de diseño accesibles) se ejecutó en `feat/theme-authoring-accessible-design-systems` (2026-11-27) y
completó la parte automatizable de la fase C del plan 04. El plan 09 (CLI de composiciones y aplicaciones de inicio) se
ejecutó en `feat/composition-cli-application-scaffolding` (2026-11-30). El plan 10 (Quartz para composiciones y
starters) se ejecutó en `feat/quartz-composition-starter-support` (2026-11-30). El plan 11 (Quartz para las 63
composiciones) se ejecutó en `feat/quartz-composition-coverage` (2026-12-01). Pendiente de publicar: ver «Publicación».

La siguiente etapa debería hacer que Volt sea fácil de instalar, componer, adaptar y
mantener en una aplicación real. El catálogo ya es suficientemente amplio para demostrar
ese valor. La prioridad es cerrar la distancia entre «funciona en la demo» y «puedo
usarlo y mantener mis cambios en mi proyecto».

Estos documentos nacieron como crítica y planificación, sin implementar código; los registros
de ejecución de cada plan dicen qué se hizo después y con qué evidencia. **“v2” nombra el horizonte de producto, no obliga a publicar un major.** Los
arreglos compatibles deben llegar en patches de v1; las capacidades aditivas, en minors.

## Documentos y orden de lectura

| Documento                                                                                                        | Para qué sirve                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [AUDIT.md](AUDIT.md)                                                                                             | Valoración, evolución, fallos reproducidos y límites de la revisión                                                      |
| [SDD.md](SDD.md)                                                                                                 | Diseño propuesto, decisiones, límites y criterios de salida                                                              |
| [01-cli-integrity.md](../archive/v2/01-cli-integrity.md)                                                         | Evitar pérdida de código y operaciones parciales al copiar                                                               |
| [02-trustworthy-docs.md](../archive/v2/02-trustworthy-docs.md)                                                   | Hacer coincidir código, ejemplos, CLI, web y contexto para IA                                                            |
| [03-consumer-contract.md](../archive/v2/03-consumer-contract.md)                                                 | Probar paquetes e instalación fuera del monorepo                                                                         |
| [04-component-contracts.md](../archive/v2/04-component-contracts.md)                                             | Mejorar composición, HTML nativo, accesibilidad y personalización                                                        |
| [05-safe-diff.md](../archive/v2/05-safe-diff.md)                                                                 | Comparar versiones sin sobrescribir las modificaciones locales                                                           |
| [06-recipes.md](../archive/v2/06-recipes.md)                                                                     | Resolver tres tareas reales con componentes existentes                                                                   |
| [07-consumer-adoption.md](../archive/v2/07-consumer-adoption.md)                                                 | Releases trazables, Recipes en ambos modos, docs y MCP por versión                                                       |
| [08-theme-authoring.md](../archive/v2/08-theme-authoring.md)                                                     | Temas propios, Theme Studio 2.0, contraste, composición adaptable                                                        |
| [09-composition-scaffolding.md](../archive/v2/09-composition-scaffolding.md)                                     | Instalar composiciones y starters con el CLI, sin red, y compararlos                                                     |
| [10-quartz-composition-parity.md](../archive/v2/10-quartz-composition-parity.md)                                 | Instalar ambos starters y sus composiciones con el backend Quartz                                                        |
| [11-quartz-composition-coverage.md](../archive/v2/11-quartz-composition-coverage.md)                             | Las 63 composiciones con Quartz: Progress, Slider, Textarea, Navigation Menu, Combobox                                   |
| [12-complete-headless-backend-coverage.md](../archive/v2/12-complete-headless-backend-coverage.md)               | Las 45 familias con Quartz: Autofill, Range Slider, Input OTP, File Upload, Drawer, Popover, Toast, Toolbar, Date Picker |
| [13-quartz-form-field-integration.md](../archive/v2/13-quartz-form-field-integration.md)                         | Checkbox, Switch y Select de Quartz integrados en Form Field                                                             |
| [14-consumer-integrity-release-fidelity.md](../archive/v2/14-consumer-integrity-release-fidelity.md)             | IDs de paquete y copia aislados, resto de Form Field, LICENSE y frescura de la web                                       |
| [15-production-readiness-supply-chain.md](../archive/v2/15-production-readiness-supply-chain.md)                 | CI determinista, cadena de suministro, Combobox y OTP                                                                    |
| [16-product-quality-intelligent-adoption.md](../archive/v2/16-product-quality-intelligent-adoption.md)           | Descubrimiento MCP, guía por backend y versión, onboarding, actualizaciones y Recipes                                    |
| [17-first-class-dual-backend.md](../archive/v2/17-first-class-dual-backend.md)                                   | Selección de backend y distribución, temas locales, CI por impacto (parcial)                                             |
| [18-dual-backend-production-parity.md](../archive/v2/18-dual-backend-production-parity.md)                       | Paridad visual y de comportamiento entre backends, demos y API por backend, auditoría de excepciones                     |
| [19-final-backend-consumer-reliability.md](../archive/v2/19-final-backend-consumer-reliability.md)               | Flecha del tooltip, eventos del dropdown, pila de toasts en Quartz, anclajes, fiabilidad, matriz de consumidores         |
| [20-release-trust-production-assurance.md](../archive/v2/20-release-trust-production-assurance.md)               | Carga de demos Quartz recuperable, cola de toasts, fuentes de paridad, documentación de paquetes, candidato 1.5.0        |
| [21-production-reliability-release-validation.md](../archive/v2/21-production-reliability-release-validation.md) | Drawer estrecho, ciclo de animaciones, MCP según versión, heap de toasts en producción, candidato 1.5.1                  |
| [23-quartz-native-integration-architecture.md](../archive/v2/23-quartz-native-integration-architecture.md)       | Quartz 0.17: opciones de overlay, virtualización, cola de toasts e inventario de workarounds                             |
| [24-production-reliability-quartz-readiness.md](../archive/v2/24-production-reliability-quartz-readiness.md)     | Modales y teclado en Safari, Select virtualizado, aplicación integrada, preparación de Quartz                            |
| [29-production-hardening-v2-readiness.md](plans/29-production-hardening-v2-readiness.md)                         | Instalación, controles reemplazados, listas largas, entrada compartida, requisitos de Quartz y preparación de v2         |

## Hoja de ruta

| Orden | Entrega y resultado visible                                                                               | Prioridad | Tamaño relativo | Dependencia          | Estado                                                                                         |
| ----- | --------------------------------------------------------------------------------------------------------- | --------- | --------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| 1     | `init` repetible y `add` coherente para varios componentes                                                | P0        | S–M             | Ninguna              | Hecho: #249 (A/B), #260 (C)                                                                    |
| 2     | Ejemplos utilizables y una sola declaración de cada API/estado                                            | P1        | M               | 1 para validar copia | Hecho: #260                                                                                    |
| 3     | Un consumidor limpio instala, compila y funciona                                                          | P1        | M               | 1–2                  | Hecho: #260 (`pnpm check:consumer`)                                                            |
| 4     | Controles que se integran bien en formularios, enlaces y overlays                                         | P1        | M, por familia  | 3                    | Hecho: `feat/consumer-lifecycle-reliability`                                                   |
| 5     | El consumidor puede revisar qué cambió sin perder su código                                               | P2        | M               | 1–3                  | Hecho: `volt add --track`, `volt diff` (ídem)                                                  |
| 6     | Ajustes, búsqueda asíncrona y tabla con estados completos                                                 | P2        | M, por receta   | 2–4                  | Hecho: recetas verificadas y corregidas (ídem)                                                 |
| 7     | Lo que la web anuncia funciona con lo que npm sirve hoy                                                   | P1        | M               | 1–6                  | Hecho: plan 07 (publicación bloqueada en npm)                                                  |
| 8     | Un tema diseñado en Theme Studio funciona igual en la app                                                 | P1        | M               | 1–7                  | Hecho: plan 08 (AT manual pendiente)                                                           |
| 9     | Una pantalla completa se instala con un comando y se mantiene                                             | P1        | M               | 1–8                  | Hecho: plan 09 (AT manual pendiente)                                                           |
| 10    | La misma aplicación se instala con Quartz, sabiendo qué soporta                                           | P2        | M               | 9                    | Hecho: plan 10 (Quartz experimental)                                                           |
| 11    | Todas las composiciones de Recipes se instalan con Quartz                                                 | P2        | M               | 10                   | Hecho: plan 11 (Quartz experimental)                                                           |
| 13    | Con Quartz, Form Field conecta Checkbox, Switch y Select                                                  | P2        | S–M             | 11                   | Hecho: plan 13 (AT manual pendiente)                                                           |
| 14    | Paquete y copia conviven; lo publicado y lo anunciado coinciden                                           | P1        | M               | 13                   | Hecho: plan 14 (AT manual pendiente)                                                           |
| 15    | La CI no depende de Glossa; la cadena de publicación está fijada                                          | P1        | M               | 14                   | Hecho: plan 15 (AT manual pendiente)                                                           |
| 16    | El agente y el desarrollador eligen y actualizan con datos verificados                                    | P1        | M               | 15                   | Hecho: plan 16 (AT manual pendiente)                                                           |
| 17    | Se elige backend y distribución; una app copiada puede ser dueña del tema                                 | P1        | L               | 16                   | Parcial: plan 17 (ver registro)                                                                |
| 18    | Los dos backends se ven y se comportan igual, y lo que difiere está escrito                               | P1        | L               | 17                   | Hecho con pendientes: plan 18 (Quartz experimental, AT manual pendiente)                       |
| 19    | Los adaptadores que faltaban existen y la fiabilidad del consumidor está medida                           | P1        | L               | 18                   | Hecho con pendientes: plan 19 (Quartz experimental, AT manual pendiente)                       |
| 20    | Lo que se publica está documentado, verificado y es actualizable sin sorpresas                            | P1        | L               | 19                   | Hecho con pendientes: plan 20 (Quartz en ng 22 bloqueado upstream, AT manual pendiente)        |
| 21    | Lo que la auditoría de diciembre encontró en producción está corregido o registrado                       | P1        | L               | 20                   | Hecho con pendientes: plan 21 (Quartz en ng 22 bloqueado upstream, AT manual pendiente)        |
| 23    | Quartz 0.17 integrado: overlays, listas largas en ambos motores y una sola cola de toasts                 | P2        | L               | 21                   | Hecho con pendientes: plan 23 (AT manual pendiente)                                            |
| 24    | Los defectos de foco y teclado encontrados están corregidos y Quartz tiene criterios de promoción         | P0        | L               | 23                   | Hecho con pendientes: plan 24 (Quartz experimental, AT manual pendiente)                       |
| 29    | Instalar, reemplazar un control y paginar funcionan en ambos motores, y lo que falta para v2 está escrito | P0        | L               | 28                   | Hecho con pendientes: plan 29 (v2 no está lista: quartz#92, estabilidad de Quartz y AT manual) |
| 30    | La primera hora funciona: README, traducciones sin espera, tipos en Select y documentación al día         | P0        | M               | 29                   | Hecho con pendientes: plan 30 (textos en Glossa, portada, Select, AT manual)                   |

S significa una modificación localizada; M requiere varios cambios revisables. No son
estimaciones de días. Ejecutar una fase por PR cuando sea posible. No hace falta esperar
a terminar toda la hoja de ruta para entregar el arreglo del paso 1.

**Versión mínima de esta iniciativa:** completar 1–3. Ya resuelve fallos reales y aumenta
la confianza sin ampliar el runtime. Si el mantenimiento disponible es escaso, detenerse
ahí y evaluar uso real antes de empezar 4–6.

## Cambios incompatibles anotados para la 2.0

La API 1.x solo admite cambios aditivos. Lo que sigue está decidido como dirección, no hecho:

- **Tipar `value` en Select y Combobox.** Las funciones y las colecciones ya usan el tipo del consumidor
  (`VoltSelect<T>`, `VoltCombobox<T>`); `value` sigue siendo `unknown`. Tiparlo como `T | T[] | null` se probó y deja de
  compilar código 1.x correcto: un `readonly string[]` en modo `multiple` y las lecturas o subclases que llaman a
  `displayWith` con otro tipo. Además `(valueChange)` daría la unión, no `T`, porque un mismo componente sirve para
  selección simple y múltiple. En la 2.0 conviene separar ambos modos antes de tiparlo.
- **`class` en `volt-button` se aplicará una sola vez.** En 1.x un `class` estático queda en el host y además llega al
  `<button>` interior, así que un margen o un ancho cuentan dos veces. Se mantiene porque hay código que depende de
  `ml-auto` o `w-full` en el host. En la 2.0 debe ir solo al botón, como en Select e Input (`forwardClassFromHost`), y el
  hueco de maquetación será responsabilidad del contenedor. Mientras tanto se recomienda `<button voltButton>`.

## Instrucciones para el siguiente modelo

> Lee `AGENTS.md`, `specs/GUARDRAILS.md`, `specs/v2/SDD.md` y el plan que te indique.
> Verifica el commit y el estado de trabajo actuales: la auditoría describe una base
> concreta, no garantiza que los fallos sigan presentes. Ejecuta la primera fase sin
> completar de ese plan. Reproduce primero el problema; si ya está resuelto, registra
> la evidencia y continúa. Conserva cambios ajenos y la API pública v1. Usa los patrones
> de `specs/patterns/` contrastándolos con el código actual. No ejecutes otros planes,
> no publiques ni despliegues. Actualiza las casillas y el registro de ejecución con
> archivos, comandos, resultados, limitaciones y siguiente paso. No marques un criterio
> como cumplido por haber escrito el test: debe haber pasado.

Los comandos de verificación se ejecutan con el prefijo `rtk` cuando RTK está instalado (es opcional
por máquina; ver `CLAUDE.md`). Todos los comandos citados en los planes existen ya.

## Publicación

Ningún PR de esta iniciativa publica. Estado verificado el 2026-12-03: npm sirve `@voltui/components` 1.4.1,
`@voltui/cli` 1.4.0 y `@voltui/agent` 0.6.1, con sus GitHub Releases. El plan 14 queda en `[Unreleased]` (components
minor, CLI minor, agente sin cambios); subir versiones es el paso de release del propietario (`RELEASING.md`).

## Relación con los planes anteriores

`specs/SPEC.md`, `specs/archive/v*.md` y el SDD raíz documentan la trayectoria de v1.
Esta propuesta recomienda cambiar la prioridad post-v1: **aplazar el headless propio y
la distribución sin Tailwind**. Esa recomendación está motivada en el nuevo SDD; no es
una afirmación de que el roadmap público ya haya cambiado. El plan 02 incluye actualizar
la comunicación correspondiente al adoptar esta ruta. No reabrir fases históricas ni
reimplementar contratos que ya funcionan.

Registro de cada plan en su sección «Registro de ejecución».
