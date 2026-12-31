---
title: 'Inicio rápido'
description: 'Renderiza tu primer Button de Volt UI en una aplicación Angular: los requisitos, los comandos, los estilos globales y el componente, instalando el paquete de npm o copiándolo con la CLI.'
group: 'Primeros pasos'
order: 2
---

Esta página lleva una aplicación Angular hasta un Button con estilos. Elige cómo llega el código a tu proyecto. Las dos vías te dan el mismo componente y el mismo tema por defecto:

- **Instalar el paquete** (recomendado). Importa los componentes desde `@voltui/components` y recibe las correcciones con cada versión.
- **Copiar con la CLI**. El código queda en `src/app/ui` y el CSS del tema en `src/styles/volt`. Cada línea es tuya y la aplicación no depende de `@voltui/components`.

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

:::

## Resultado esperado

Ejecuta `ng serve`. El botón se renderiza con el tema por defecto, exactamente así:

::demo[quickstart-button]

Si aparece como texto plano sin relleno ni color, Tailwind no está procesando la hoja de estilos. Comprueba que existe `.postcssrc.json` y que `@import 'tailwindcss'` va antes que el tema.

## Un flujo que acaba en Angular editable, no en dependencia del proveedor

La CLI resuelve las dependencias entre componentes, escribe archivos legibles y mantiene los selectores coherentes con un flujo centrado en el código.

### Añade componentes con un solo comando

La CLI resuelve las dependencias entre componentes y escribe archivos legibles en `src/app/ui`. `volt theme add` copia también el CSS del tema, así que una aplicación que solo copia nunca depende del paquete.

```bash
$ npx @voltui/cli init
$ npx @voltui/cli add dialog form-field theme
$ npx @voltui/cli theme add ember-soft

✓ dialog       src/app/ui/dialog
✓ form-field   src/app/ui/form-field
✓ theme        src/app/ui/theme
✓ button       src/app/ui/button   (dependency)
✓ ember-soft   src/styles/volt     (theme CSS)
```

### Úsalos como código Angular que escribiste tú

Componentes standalone, inputs con signals y OnPush en todas partes. Impórtalos desde `./ui` y se comportan como el resto de tu app.

:::code settings.page.html

```html
<!-- imports: [UiFormField, UiLabel, UiInput, UiButton] -->
<ui-form-field>
  <ui-label>Workspace</ui-label>
  <ui-input [(value)]="name" />
</ui-form-field>

<ui-button (click)="save()">Save</ui-button>
```

### Comportamiento incluido

ng-primitives se encarga del foco, la navegación por teclado, los overlays y los contratos ARIA; Volt UI, del estilo listo para producto.

```text
# ui-select. Keys: ↑ ↓ Enter Esc
- combobox "City" [expanded]
- listbox:
  - option "Kyiv"
  - option "Madrid" [selected]
  - option "Valencia" [disabled]
```

### Define la marca una sola vez, al arrancar

`provideVoltTheme()`, desde tu copia en `./ui/theme`, aplica la paleta, la forma y el modo oscuro en el servidor y en el navegador, así que el primer pintado ya lleva tu marca.

:::code app.config.ts

```ts
// styles.css: @import './styles/volt/presets/ember-soft.css';
import { ApplicationConfig } from '@angular/core';
import { provideVoltTheme } from './ui/theme';

export const appConfig: ApplicationConfig = {
  providers: [provideVoltTheme({ color: 'ember', style: 'soft', dark: false })],
};
```

### Cambia cualquier línea. No hay nada que expulsar

Las variantes viven en un archivo CVA junto a cada componente y las clases se combinan con `cn()`. Añade un tamaño, renombra un input, borra lo que no necesites.

:::code ui/button/variants.ts

```ts
export const buttonVariants = cva('inline-flex items-center', {
  variants: {
    size: {
      sm: 'h-8 px-3 text-sm',
      md: 'h-10 px-4',
      xl: 'h-14 px-8 text-lg', // yours now
    },
  },
});
```

### Deja que tu agente lo escriba al estilo Volt

`npx @voltui/agent` instala el servidor MCP, una skill y reglas para el editor, para que Claude Code, Cursor o Copilot usen el selector correcto a la primera.

```bash
$ npx @voltui/agent claude

Claude Code
  created   .mcp.json
  created   .claude/skills/volt-ui/SKILL.md
  → Restart Claude Code for the MCP server and skill to load.
```

## Backend headless

El backend cambia lo que se ejecuta por debajo, no el aspecto de Volt ni lo que promete. Elígelo con independencia de cómo llega el código a tu proyecto.

- **ng-primitives** (predeterminado). Los 44 componentes, en Angular 21.2+, 22.
- **Quartz Headless** (experimental). 44 de 44 componentes: 34 con implementación Quartz y 10 que no usan ningún motor. Se instala sin avisos en Angular 21.2+, 22.

Ambos backends llevan las mismas clases y leen los mismos tokens de diseño, así que un tema se ve igual en los dos. Donde la API de un motor difiere de verdad, la página del componente lo indica junto a la API afectada. Las páginas de componentes ejecutan sus demos en vivo con el backend que elijas en su menú Backend headless.

ng-primitives es el backend por defecto y cubre todos los componentes en Angular 21.2+ y 22. Quartz Headless es **experimental**. Para probarlo, añade `--base=quartz` a `volt init` y `volt add`, o instala `@quartz-headless/core` y `@quartz-headless/primitives` junto al paquete e importa desde `@voltui/components/quartz`. Quartz Headless admite las mismas versiones de Angular. [Las diferencias registradas](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) indican lo que todavía no tiene.

## Siguientes pasos

- [Explora los componentes](/es/docs/components): la vista previa en vivo, la API y el código de cada componente.
- [Temas](/es/docs/themes): cinco paletas, cinco estilos y modo oscuro. `provideVoltTheme()` los aplica al arrancar.
- [Theme Studio](/es/create-theme): crea tu propia paleta y expórtala.
- [Versionado y estabilidad](/es/docs/versioning): qué promete cada estado, Stable, Beta y Experimental.
- [Volt UI Recipes](https://recipes.voltui.dev/es): secciones completas, layouts y starters hechos con estos componentes.
- [Integración con IA](/es/docs/mcp): da a tu agente de código el catálogo mediante MCP.
