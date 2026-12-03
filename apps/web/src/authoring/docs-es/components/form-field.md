---
title: 'Form Field'
description: 'Envoltorio de formulario accesible con etiqueta, pista y texto de error.'
group: 'Formularios'
order: 10
---

## Ejemplo

::demo[form-field-example]

El ejemplo de arriba es este archivo, renderizado en vivo:

::source{file="apps/web/src/app/doqs/examples/form-field-example.ts" title="form-field-example.ts"}

## Zona de pruebas

Cambia los inputs e interactúa con la vista previa: el panel de eventos muestra lo que emite el componente y el código sigue tus ajustes.

::playground[form-field]

## Formularios y accesibilidad

- Dentro de `<volt-form-field>`, `<volt-label>` etiqueta el control mediante `aria-labelledby`, y al pulsarla se enfoca el control. No hacen falta ids; fuera de un form field, usa `<volt-label htmlFor>`.
- `<volt-hint>` forma siempre parte de la descripción del control (`aria-describedby`).
- `<volt-error>` entra en la descripción mientras está renderizado y fallan los validadores del control, y sale de ella al eliminarse: no queda ninguna referencia a un mensaje eliminado.
- Sin Angular Forms —un campo validado con signals, `<volt-input [state]="invalid() ? 'error' : 'default'" />`— no hay validador que leer, así que un `<volt-error>` renderizado describe el control mientras está en el DOM. Renderízalo bajo el mismo `@if` que el estado de error.
- `aria-invalid="true"` se pone en el control (no en un envoltorio) en cuanto es inválido y está tocado, así que el error no se transmite solo con el color.
- **Anuncio de errores:** `<volt-error>` es una alerta que se anuncia al insertarse. Renderízalo cuando el usuario haya salido del campo o enviado el formulario (`@if (control.touched && control.invalid)`), como en el ejemplo, y no en cada pulsación. Para una validación que deba esperar a que el usuario salga del campo, usa `updateOn: 'blur'` de Angular.
- **Checkbox, Switch y Select** se conectan igual, en los dos backends headless: no hacen falta `htmlFor` ni `aria-label`, y su `id`, las ayudas, los errores, `aria-invalid` y el estado de Forms (`data-*`) siguen al control. Al pulsar la etiqueta, un checkbox o switch recibe el foco y cambia una sola vez; un select recibe el foco sin abrirse.
- Un `aria-describedby` propio en `<volt-checkbox>`, `<volt-switch>` o `<volt-select>` se añade a las descripciones del campo, no las sustituye. Fuera de un form field se escribe en el control en el navegador, después del renderizado.
- Un checkbox o switch obligatorio necesita `Validators.requiredTrue`: `required` por sí solo acepta `false`.
- Los ids generados se numeran por aplicación, así que servidor y navegador coinciden durante la hidratación.
- Un control por form field. Funciona con `volt-input`, `volt-textarea`, `volt-select` y controles nativos con `ngpInput`.

## Referencia de la API

::demo[api-form-field]

## Instalación

Copia el código en tu proyecto:

```bash
npx @voltui/cli add form-field
```

O impórtalo desde el paquete:

```bash
npm install @voltui/components
```

## Código fuente

Copia este código en tu proyecto. El componente usa `ng-primitives/form-field`.

::source{file="packages/volt/src/lib/components/form-field/form-field.ts" title="form-field.ts"}

::source{file="packages/volt/src/lib/components/form-field/form-field-label.ts" title="form-field-label.ts"}

::source{file="packages/volt/src/lib/components/form-field/form-field-hint.ts" title="form-field-hint.ts"}

::source{file="packages/volt/src/lib/components/form-field/form-field-error.ts" title="form-field-error.ts"}
