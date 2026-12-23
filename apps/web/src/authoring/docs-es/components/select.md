---
title: 'Select'
description: 'Muestra una lista de opciones para que el usuario elija, activada por un botón.'
group: 'Formularios'
order: 13
---

## Ejemplo

::demo[select-example]

El ejemplo de arriba es este archivo, renderizado en vivo:

::source{file="apps/web/src/app/doqs/examples/select-example.ts" title="select-example.ts"}

### Select nativo

Una alternativa más ligera a `volt-select` para casos sencillos: es el elemento `<select>` nativo de verdad (comportamiento completo del selector móvil/nativo, funciona con `formControl`/`ngModel` sin más), con estilo acorde al tema.

::demo[native-select-example]

::source{file="apps/web/src/app/doqs/examples/native-select-example.ts" title="native-select-example.ts"}

## Zona de pruebas

Cambia los inputs e interactúa con la vista previa: el panel de eventos muestra lo que emite el componente y el código sigue tus ajustes.

::playground[select]

## Formularios y accesibilidad

- El disparador es un `<button role="combobox">` nativo con `aria-expanded` y, mientras está abierto, `aria-controls` apuntando al popup `role="listbox"` y `aria-activedescendant` a la `role="option"` activa. Las opciones seleccionadas llevan `aria-selected="true"`; las deshabilitadas, `aria-disabled="true"`.
- Nómbralo con un `<volt-label>` dentro de `<volt-form-field>` o con `aria-label`. `required` fija `aria-required`.
- Teclado: las flechas lo abren y recorren las opciones (saltando las deshabilitadas), Inicio y Fin van a la primera y la última mientras está abierto, Enter o Espacio seleccionan, Escape cierra y el foco vuelve al disparador. Escribir una letra no salta a ninguna opción (no hay búsqueda incremental); usa Listbox o Combobox cuando la lista sea larga.
- El popup se añade a `<body>` (`container`) y se voltea para seguir dentro de la ventana (`flip`); se elimina cuando el select se cierra o se destruye.
- Con Forms, una selección notifica el valor una sola vez. El control se marca como tocado cuando el foco sale del select —no cuando una pulsación del puntero lleva el foco al popup—, así que un select obligatorio no muestra su error mientras el usuario está eligiendo.
- El disparador muestra el valor mediante `displayWith` (por defecto `String(value)`), porque las etiquetas de las opciones no se renderizan con el popup cerrado. Pasa `displayWith` para mostrar una etiqueta.
- Punto de entrada de Quartz: el mismo contrato, incluidos `container` y `flip`.

## Listas largas

Coloca `volt-virtual-options` dentro de `volt-select-content` y solo se montan las filas visibles, en los dos backends. Todas las filas miden `itemSize` píxeles, los valores son únicos y la lista completa ya está cargada; da a cada `volt-select-item` el `index` que recibe la plantilla. No admite filas de altura variable, grupos ni paginación remota.

::demo[availability-virtual-selection]

```html
<volt-select aria-label="City" [displayWith]="cityName">
  <volt-select-content>
    <volt-virtual-options [items]="cities" [itemLabel]="cityName" [itemSize]="32">
      <ng-template let-city let-index="index">
        <volt-select-item [value]="city" [index]="index">{{ city.name }}</volt-select-item>
      </ng-template>
    </volt-virtual-options>
  </volt-select-content>
</volt-select>
```

## Referencia de la API

::demo[api-select]

## Instalación

Copia el código en tu proyecto:

```bash
npx @voltui/cli add select
```

O impórtalo desde el paquete:

En Angular 22:

```bash
npm install @voltui/components @angular/cdk@22
```

En Angular 21.2 o una versión 21 posterior:

```bash
npm install @voltui/components @angular/cdk@21
```

Mantén `@angular/cdk` en la misma versión mayor que Angular: si no, npm elige la más reciente, que un Angular anterior no puede instalar.

::demo[source-select]
