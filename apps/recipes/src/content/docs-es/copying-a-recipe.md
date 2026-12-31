---
title: Copiar una receta
description: Instala lo que necesita un bloque, layout o patrón, copia su código como paquete npm o con los componentes copiados por el CLI, y comprueba que compila en tu proyecto.
group: Primeros pasos
order: 2
---

Cada página termina con el panel de **código**. Encima del código, elige cómo usa Volt UI tu proyecto; el código, el botón de copiar y los comandos de instalación siguen esa elección.

| Modo            | Importa Volt desde                | Nombres           | Instalación                                                                                |
| --------------- | --------------------------------- | ----------------- | ------------------------------------------------------------------------------------------ |
| **Paquete npm** | `@voltui/components`              | `Volt*`, `volt-*` | `pnpm add @voltui/components @angular/cdk@<versión mayor de Angular>` + paquetes indicados |
| **Copia (CLI)** | `../ui/<componente>` (tus copias) | `Ui*`, `ui-*`     | `npx @voltui/cli add …` + paquetes indicados                                               |

La elección se mantiene al pasar de una página a otra. Las dos versiones de cada entrada se compilan en CI, en un proyecto limpio, con los paquetes que instala un consumidor.

## ¿Primera vez con Volt UI?

Una aplicación Angular nueva no tiene ni Tailwind CSS v4 ni un tema de Volt. Sin ellos, un bloque compila pero se ve sin estilos. Este es el camino completo para un bloque, desde un proyecto vacío; el resto de la guía explica cada parte.

Configura Tailwind CSS una sola vez, desde la raíz del proyecto:

```bash
npm install -D tailwindcss @tailwindcss/postcss
```

:::code .postcssrc.json

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

Añade el bloque y carga un tema después de Tailwind:

:::tabs Modo de distribución

:::tab Paquete npm

```bash
npx @voltui/cli composition add blocks/hero --mode=package --install
```

:::code src/styles.css

```css
@import 'tailwindcss';
@import '@voltui/components/themes.css';
```

:::tab Copia (CLI)

```bash
npx @voltui/cli composition add blocks/hero --mode=copy --install
npx @voltui/cli theme add volt-sharp
```

:::code src/styles.css

```css
@import 'tailwindcss';
@import './styles/volt/presets/volt-sharp.css';
```

:::

Muéstralo. En cada archivo que añades están el nombre de su clase y su selector:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { HeroSpotlight } from './hero-spotlight/hero-spotlight';

@Component({
  selector: 'app-root',
  imports: [HeroSpotlight],
  template: `<app-hero-spotlight />`,
})
export class App {}
```

Ejecuta `ng serve`: la hero se ve como en su vista previa. No hace falta ninguna línea `@source`: el tema del paquete registra sus propias clases y Tailwind ya lee los archivos de `src/`.

## Si añades varios bloques

Un proyecto nuevo de Angular avisa cuando la primera descarga pasa de 500 kB sin comprimir (`bundle initial exceeded maximum budget`) y no compila a partir de 1 MB. Dos o tres bloques en una página pueden llegar al aviso: no significa que algo esté roto. Carga los bloques que quedan por debajo de la primera pantalla cuando se vayan a ver y su código dejará de contar:

:::code src/app/app.ts

```ts
import { Component } from '@angular/core';
import { HeroSpotlight } from './hero-spotlight/hero-spotlight';
import { PricingTiers } from './pricing-tiers/pricing-tiers';

@Component({
  selector: 'app-root',
  imports: [HeroSpotlight, PricingTiers],
  template: `
    <app-hero-spotlight />
    @defer (on viewport) {
      <app-pricing-tiers />
    } @placeholder {
      <div class="min-h-screen"></div>
    }
  `,
})
export class App {}
```

Si tu página necesita más desde el principio, sube `budgets` en `angular.json` hasta un tamaño que aceptes.

## 1. Instala lo que necesita

Ejecuta los comandos que aparecen bajo el código. Se leen del propio código, así que no pueden quedarse desactualizados:

- **Paquete npm**: `@voltui/components` y cualquier otro paquete que importe la entrada (la mayoría usa `lumen-icons` para los iconos).
- **Copia (CLI)**: `npx @voltui/cli add` con todos los componentes de Volt que importa la entrada. El CLI copia también sus dependencias y lista los paquetes npm que necesitan (añade `--install` para instalarlos). Después, los demás paquetes que importe la entrada.

## 2. Copia los archivos

Usa el botón **Copiar**. Conserva el nombre del archivo y copia en la misma carpeta cualquier archivo de apoyo que aparezca debajo (por ejemplo `contact-map.data.ts`).

- **Paquete npm**: guárdalo donde tu proyecto guarda las funcionalidades, por ejemplo `src/app/pricing-tiers/pricing-tiers.ts`.
- **Copia (CLI)**: guárdalo en `src/app/<carpeta>/`. Sus imports apuntan a `../ui/<componente>`, es decir, `src/app/ui/`, donde escribe `volt add` por defecto. Si tus componentes están en otro sitio, cambia esas rutas.

## 3. Úsalo

```ts
import { Component } from '@angular/core';
import { PricingTiers } from './pricing-tiers/pricing-tiers';

@Component({
  imports: [PricingTiers],
  template: `<app-pricing-tiers />`,
})
export class PricingPage {}
```

## 4. Dale tu tema

Las entradas solo usan tokens del tema (`bg-primary`, `rounded-md`), así que se aplican tu tema de Volt y el modo oscuro. Nada lleva marca.

> [!NOTE]
> Los patrones incluyen una función `fake*` (`fakeSave`, `fakeSearch`, `fakeFetch`) que ocupa el lugar de tu servicio. Sustitúyela; consulta [Patrones de flujo](/es/docs/workflow-patterns).
