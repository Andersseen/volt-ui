---
title: 'Introducción'
description: 'Volt UI es una colección de componentes de Angular reutilizables y accesibles, inspirada en shadcn/ui. Instala el paquete o copia el código en tu proyecto y hazlo tuyo.'
group: 'Primeros pasos'
order: 1
---

> [!TIP]
> ¿Primera vez con Volt UI? El [Inicio rápido](/es/docs/quickstart) renderiza un Button en unos pocos comandos, con la CLI o con el paquete de npm. Esta página explica las opciones que hay detrás.

::demo[availability-quartz]

<!-- backend-coverage:start -->

Los componentes se construyen sobre [ng-primitives](https://ng-primitives.dev). Un segundo punto de entrada, **experimental**, `@voltui/components/quartz`, tiene versión sobre Quartz Headless de 45 de las 45 familias de componentes: 34 con implementación propia y 11 que no necesitan motor headless y comparten el código. Cobertura no significa comportamiento idéntico: [las diferencias registradas](https://github.com/Andersseen/volt-ui/blob/main/docs/headless-backends.md) enumeran los inputs y nombres que Quartz no tiene. Quartz Headless 0.20.0 se instala en Angular 21.2+ y 22 con la resolución de peers normal de npm.

<!-- backend-coverage:end -->

## Opciones de instalación

Hay tres formas de usar los componentes de Volt UI en tu proyecto:

### Opción 1: paquete de npm

Instala la librería directamente desde npm e importa los componentes en tu proyecto.

En Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

En Angular 21.2 o una versión 21 posterior:

```bash
npm install @voltui/components @angular/cdk@21
```

Mantén `@angular/cdk` en la misma versión mayor que Angular: si no, npm elige la más reciente, que un Angular anterior no puede instalar.

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

Después importa: `from '@voltui/components'`.

### Opción 2: CLI (estilo shadcn)

Copia los archivos fuente de los componentes a tu proyecto con el prefijo ui-*. Personalización total.

```bash
npx @voltui/cli init
npx @voltui/cli add button card input --install
npx @voltui/cli theme add volt-sharp
```

Usa `--dry-run` para previsualizar los archivos y `--force` para sobrescribir componentes ya editados.
Para ver qué cambia una versión nueva en un componente que personalizaste, ejecuta `volt diff <componente>`
con esa versión: solo lee, y las copias añadidas con `--track` indican además si cada archivo lo
cambiaste tú o Volt.

::demo[availability-cli]

### Opción 3: copiar y pegar

Explora las demos de los componentes y copia el código directamente. Control total sobre la implementación. [Ver componentes](/es/docs/components)

## Convenciones de nombres

Volt UI usa prefijos distintos para el código de la librería y para lo que genera la CLI.

| Contexto              | Selector               | Nombre de clase | Ruta de importación    |
| --------------------- | ---------------------- | --------------- | ---------------------- |
| Código de la librería | `volt-*` / `[voltXxx]` | `VoltXxx`       | `'@voltui/components'` |
| Salida de la CLI      | `ui-*` / `[uiXxx]`     | `UiXxx`         | `'./ui/<component>'`   |

## Requisitos previos

Antes de usar los componentes de Volt UI, asegúrate de tener instaladas estas dependencias:

### paquete de npm

Las dependencias de runtime se incluyen automáticamente. Importa el CSS del tema una vez en tu hoja de estilos global.

En Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

En Angular 21.2 o una versión 21 posterior:

```bash
npm install @voltui/components @angular/cdk@21
```

### CLI / copiar y pegar — dependencias de runtime

```bash
npm install ng-primitives @angular/cdk@22 class-variance-authority clsx tailwind-merge
```

En Angular 21 usa `@angular/cdk@21`. `volt add <componente> --install` elige las versiones por ti.

Los componentes copiados no llevan CSS. Copia el tema como archivos tuyos con `volt theme add` (CLI 1.5.0+), de modo que una aplicación que solo copia no depende de `@voltui/components`, e impórtalo después de Tailwind:

```bash
npx @voltui/cli theme add volt-sharp
```

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

O instala `@voltui/components` solo por su hoja de estilos e importa las dos líneas de la sección Tailwind CSS v4.

### Tailwind CSS v4

Los componentes de Volt incluyen el CSS de disposición crítico, así que quien consuma el paquete de npm no necesita una directiva `@source` para `node_modules`.

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

Después crea `.postcssrc.json` con el plugin de PostCSS e importa Tailwind **antes** del tema en tu hoja de estilos global (`src/styles.css`). Sin ambos, Tailwind no genera nada: los componentes pierden sus utilidades de espaciado y maquetación, y también cualquier composición que copies.

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

## Sistema de temas

Volt UI ofrece tokens semánticos de Tailwind mediante custom properties de CSS. Configura el tema en la configuración de tu app.

```ts
// app.config.ts — passed to bootstrapApplication(App, appConfig) in main.ts
import { ApplicationConfig } from '@angular/core';
import { provideVoltTheme } from '@voltui/components';

export const appConfig: ApplicationConfig = {
  providers: [
    provideVoltTheme({
      color: 'volt', // volt | ember | sage | dusk | glacier
      style: 'sharp', // sharp | soft | brutal | ghost | retro
      dark: false,
    }),
  ],
};
```

Añade `density: 'compact' | 'comfortable' | 'spacious'` para fijar la escala de espaciado (desde `@voltui/components` 1.4.1).

::demo[availability-theme-density]

## Estructura del proyecto

Al usar la CLI, los componentes se añaden a la carpeta ui de tu proyecto:

```text
src/app/
  ui/
    button/
      button.ts
      index.ts
    card/
      card.ts
      index.ts
    ...
```

## Uso

Tras añadir un componente, impórtalo y úsalo en tus componentes de Angular:

```ts
// Fragment: copy mode, after `volt add button` (your copied ./ui/button).
import { Component } from '@angular/core';
import { UiButton } from './ui/button';

@Component({
  selector: 'app-my-component',
  imports: [UiButton],
  template: '<ui-button variant="solid">Click me</ui-button>',
})
export class MyComponent {}
```

## Componentes de overlay

Dialog, drawer, popover, tooltip y dropdown-menu usan una directiva de atributo como disparador que referencia un `<ng-template>` con el contenido de la superposición.

```html
<button [uiDialog]="dialogTpl">Open Dialog</button>

<ng-template #dialogTpl let-close="close">
  <div uiDialogOverlay></div>
  <div uiDialogContent>
    <h2 uiDialogTitle>Confirm</h2>
    <p uiDialogDescription>Are you sure?</p>
    <ui-button (click)="close()">Confirm</ui-button>
  </div>
</ng-template>
```

## Catálogo de componentes

Los componentes marcados como **estables** tienen una API asentada, tests que comprueban su propio comportamiento y uso documentado. **Beta** marca las incorporaciones recientes cuya API aún puede cambiar en una versión menor. La política completa está en [Versionado y estabilidad](/es/docs/versioning).

::demo[component-catalog]

## Herramientas de IA para consumidores

Volt UI incluye tres formas complementarias de dar a los asistentes de IA contexto completo sobre sus componentes, selectores y convenciones.

- [Skills de agente](/es/docs/ai-skill) — Guías breves para Claude Code, Codex y OpenCode: cuándo usar Volt, qué componente encaja y cómo componerlo.
- [Servidor MCP](/es/docs/ai-mcp) — Herramientas MCP alojadas para listar componentes, obtener ejemplos y generar comandos de la CLI.
- [Referencia de prompt](/es/docs/ai-prompt) — Un prompt en un solo archivo para pegar en cualquier chat de LLM y obtener selectores y ejemplos correctos.

## Siguientes pasos

- [Inicio rápido](/es/docs/quickstart) — Renderiza tu primer componente, paso a paso.
- [Temas](/es/docs/themes) — Aprende a personalizar colores, tipografía y modo oscuro.
- [Componentes](/es/docs/components) — Explora todos los componentes disponibles con ejemplos y código.
- [Integración con IA](/es/docs/mcp) — Configura el servidor MCP y los snippets del IDE para Claude, Cursor, Copilot y más.
