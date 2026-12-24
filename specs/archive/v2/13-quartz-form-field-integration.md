# Plan 13 — Paridad de Form Field en Quartz (Checkbox, Switch, Select)

**Estado:** ejecutado en `feat/quartz-form-field-parity` (2026-12-03). Entrada: `043efa1`. AT manual pendiente.
**Semver:** `@voltui/components` minor (aditivo) dentro de la 1.4.1 pendiente. CLI 1.4.0 y agente 0.6.1 sin cambios de
fuente. Sin publicar (npm `latest`: 1.3.3 / 1.3.3 / 0.6.0, revisado 2026-12-03).

## Antes y después

| Control en `volt-form-field` | ng-primitives antes                      | Quartz antes       | Ambos después                               |
| ---------------------------- | ---------------------------------------- | ------------------ | ------------------------------------------- |
| Checkbox, Switch, Select     | conectado, sin `aria-describedby` propio | sin conectar       | conectado, con fusión de `aria-describedby` |
| Id de Switch en SSR          | contador de módulo                       | contador de módulo | por aplicación                              |
| Id de Textarea en SSR        | contador del realm                       | por aplicación     | por aplicación                              |

## Auditoría del resto de controles (render en jsdom, `aria-labelledby` hacia la etiqueta del campo)

| Control                                     | ng-primitives | Quartz       | Decisión                                             |
| ------------------------------------------- | ------------- | ------------ | ---------------------------------------------------- |
| Radio Group, Slider, Range Slider, Combobox | conectado     | sin conectar | Brecha real; fuera de alcance, candidata a otro plan |
| Listbox, Toggle, Toggle Group, Input OTP    | sin conectar  | sin conectar | Hay paridad; no se amplía el contrato                |
| Date Picker y demás                         | no auditado   | no auditado  | Compuestos, fuera de alcance                         |

Fuera de alcance, anotado: quedan contadores de módulo en Combobox (por defecto), el servicio de diálogo Quartz, y
`uniqueId` en la etiqueta interna de Radio y en Table Caption.

## Pruebas

- [x] `testing/form-field-controls-contract.ts`: 74 pruebas, ambos motores. Sin el cambio fallan 43.
- [x] `testing/form-field-ssr-contract.ts`: ambos motores; destapó el id de Textarea.
- [x] Consumidores empaquetados, cuatro modos.
- [ ] Lector de pantalla (filas 19–21 del checklist): NOT TESTED.

## Registro de ejecución

- `check-quartz-consumer` 21.2.0 (instalación estricta) y 22.3.2 (`--legacy-peer-deps`): 478 pasan, 8 omitidas.
- `check:consumer` 21.2.0 y 22: verde. Baseline de bundles actualizado: el fixture ganó Select, Switch y `FormsModule`.
  Con el fixture anterior la composición medía 131,3 KiB gzip (+4,0 % sobre 2026-11-25); con el nuevo, 140,3 (21.2).
- Firefox de Playwright cae dentro de `axe` (regla `button-name`) sobre un botón `role="checkbox"` nombrado por una
  `<label>` mediante `aria-labelledby`, en ambos motores. El escaneo axe de la región de campos se omite en Firefox; los
  nombres, descripciones y estados se verifican allí con `forms-state.spec.ts`.
