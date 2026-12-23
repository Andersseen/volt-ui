---
title: 'Inicio rápido'
description: 'Renderiza tu primer Button de Volt UI en una aplicación Angular: los requisitos, los comandos, los estilos globales y el componente, copiándolo con la CLI o instalando el paquete de npm.'
group: 'Primeros pasos'
order: 2
---

Esta página lleva una aplicación Angular hasta un Button con estilos. Elige cómo llega el código a tu proyecto. Las dos vías te dan el mismo componente y el mismo tema por defecto:

- **Copiar con la CLI** (recomendado). El código queda en `src/app/ui` y el CSS del tema en `src/styles/volt`. Cada línea es tuya y la aplicación no depende de `@voltui/components`.
- **Instalar el paquete**. Importa los componentes desde `@voltui/components` y recibe las correcciones con cada versión.

Todos los comandos de abajo usan el backend headless por defecto, **ng-primitives**. El backend experimental Quartz Headless se explica [al final de esta página](#backend-headless).

## Requisitos

| Qué          | Versión                                                                  |
| ------------ | ------------------------------------------------------------------------ |
| Angular      | 21.2 o posterior, o 22, con componentes standalone                       |
| Tailwind CSS | v4, mediante PostCSS (sin `tailwind.config.js`)                          |
| Backend      | ng-primitives (por defecto). Quartz Headless es experimental y opcional. |

Si la aplicación todavía no usa Tailwind CSS v4, instálalo y crea `.postcssrc.json` en la raíz del proyecto:

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

:::code .postcssrc.json

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

## Instala y renderiza un Button

:::tabs Modo de distribución

:::tab Copiar con la CLI

Ejecuta los tres comandos desde la raíz del proyecto:

```bash
npx @voltui/cli init
npx @voltui/cli add button --install
npx @voltui/cli theme add volt-sharp
```

`init` crea `src/app/ui`. `add button --install` copia Button y los archivos que necesita, y después instala sus paquetes de runtime: `ng-primitives`, `class-variance-authority`, `clsx` y `tailwind-merge`. `theme add` copia el tema por defecto (la paleta `volt` y el estilo `sharp`) en `src/styles/volt`. La CLI nunca edita tu hoja de estilos, así que importa el tema tú mismo, después de Tailwind:

:::code src/styles.css

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

Después importa el Button copiado. Su selector es `ui-button` y su clase `UiButton`:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { UiButton } from './ui/button';

@Component({
  selector: 'app-root',
  imports: [UiButton],
  template: `<ui-button>Save changes</ui-button>`,
})
export class App {}
```

:::tab Instalar el paquete

Instala el paquete y Angular CDK, una dependencia peer obligatoria que una aplicación Angular nueva todavía no tiene. El resto de paquetes de runtime llegan con `@voltui/components`:

En Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

En Angular 21.2 o una versión 21 posterior:

```bash
npm install @voltui/components @angular/cdk@21
```

Mantén `@angular/cdk` en la misma versión mayor que Angular: si no, npm elige la más reciente, que un Angular anterior no puede instalar.

Importa el tema una vez, después de Tailwind:

:::code src/styles.css

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Después importa Button desde el paquete. Su selector es `volt-button` y su clase `VoltButton`:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { VoltButton } from '@voltui/components';

@Component({
  selector: 'app-root',
  imports: [VoltButton],
  template: `<volt-button>Save changes</volt-button>`,
})
export class App {}
```

:::

## Resultado esperado

Ejecuta `ng serve`. El botón se renderiza con el tema por defecto, exactamente así:

::demo[quickstart-button]

Si aparece como texto plano sin relleno ni color, Tailwind no está procesando la hoja de estilos. Comprueba que existe `.postcssrc.json` y que `@import 'tailwindcss'` va antes que el tema.

## Backend headless

ng-primitives es el backend por defecto y cubre todos los componentes en Angular 21.2+ y 22. Quartz Headless es **experimental**. Para probarlo, añade `--base=quartz` a `volt init` y `volt add`, o instala `@quartz-headless/core` y `@quartz-headless/primitives` junto al paquete e importa desde `@voltui/components/quartz`. Quartz Headless admite las mismas versiones de Angular. [Las diferencias registradas](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) indican lo que todavía no tiene.

## Siguientes pasos

- [Explora los componentes](/es/docs/components): la vista previa en vivo, la API y el código de cada componente.
- [Temas](/es/docs/themes): cinco paletas, cinco estilos y modo oscuro. `provideVoltTheme()` los aplica al arrancar.
- [Theme Studio](/es/create-theme): crea tu propia paleta y expórtala.
- [Versionado y estabilidad](/es/docs/versioning): qué promete cada estado, Stable, Beta y Experimental.
- [Volt UI Recipes](https://recipes.voltui.dev/es): secciones completas, layouts y starters hechos con estos componentes.
- [Integración con IA](/es/docs/mcp): da a tu agente de código el catálogo mediante MCP.
