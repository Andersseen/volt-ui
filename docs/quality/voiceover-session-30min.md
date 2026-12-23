# Sesión de VoiceOver de 30 minutos

Las diez comprobaciones con más peso de [`manual-a11y-checklist.md`](manual-a11y-checklist.md), en el orden en que
conviene hacerlas. **Este guion no es un resultado:** ninguna fila cuenta como probada hasta que se registre en la lista
con los campos que pide («Add one record per row»).

Se hace en Safari sobre <https://voltui.dev>, en inglés, con el motor por defecto (ng-primitives). No hay que compilar
nada. Los controles de la web tienen otros nombres que los de la lista; aquí están los de la web.

## Preparación (2 min)

1. Safari → Ajustes → Avanzado → activa «Pulsar Tabulador para resaltar cada ítem de una página web».
2. Anota las versiones de macOS y de Safari, y la versión de Volt UI que enseña la cabecera de la web.
3. Enciende VoiceOver con `Cmd + F5`. `VO` es `Ctrl + Opción`. `Ctrl` calla la voz.
4. Si dudas de lo que ha dicho, mira el panel de subtítulos de VoiceOver y copia el texto tal cual.

## Las diez comprobaciones

| #   | Filas  | Página                        | Pasos                                                                                                                                                                                                  | Debe ocurrir                                                                                                                                                                                           | Min |
| --- | ------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- |
| 1   | 35     | `/docs/components/form-field` | Recarga. Pulsa `Tab` una vez y luego `Intro`.                                                                                                                                                          | Lo primero es «Skip to content». Después el foco está en el contenido principal y se anuncia.                                                                                                          | 1   |
| 2   | 12     | `/docs/components/form-field` | En el ejemplo, `Tab` hasta «Work email». Escribe `abc`, pulsa `Tab`, vuelve con `Mayús + Tab`. Corrige a `a@b.co` y repite.                                                                            | Al entrar: nombre, obligatorio y la ayuda «We only use it for account updates.». Al volver con `abc`: no válido y «Enter a valid email address.», una sola vez. Corregido: ni «no válido» ni el error. | 4   |
| 3   | 1      | `/docs/components/checkbox`   | `Tab` hasta «Accept terms and conditions», `Espacio` dos veces. Sigue hasta «All notifications» y pulsa `Espacio`.                                                                                     | «casilla», sin marcar → marcada → sin marcar. «All notifications» se anuncia como mixta antes de pulsar; después, marcada o sin marcar.                                                                | 2   |
| 4   | 9      | `/docs/components/select`     | En el primer ejemplo, `Tab` hasta «Produce». `Intro`, `Flecha abajo` tres veces, `Intro`. Ábrelo otra vez y pulsa `Escape`.                                                                            | Cuadro combinado «Produce», contraído. Cada opción se lee con su posición y si está seleccionada. Al elegir, el foco vuelve a «Produce» y se lee el valor nuevo. `Escape` cierra sin cambiarlo.        | 3   |
| 5   | 25     | `/docs/components/combobox`   | Entra en el campo «Select framework». Escribe `a`, baja con las flechas, pulsa `Intro`. Vuelve a escribir y pulsa `Escape`.                                                                            | El número de resultados se dice una vez. El foco no sale del campo y la opción activa se lee. `Escape` cierra la lista. (El ejemplo no tiene etiqueta: esta fila se prueba solo en parte.)             | 3   |
| 6   | 10, 39 | `/docs/components/dialog`     | Pulsa «Open Dialog». Avanza con `Tab` hasta pasar «Save changes» y retrocede con `Mayús + Tab` antes de «Name». Prueba también `VO + Flecha derecha` hasta el final. `Escape`.                         | Al abrir: diálogo, «Edit Profile» y su descripción. Ni el foco ni el cursor de VoiceOver salen del diálogo; nada de detrás se lee. Al cerrar, el foco vuelve a «Open Dialog».                          | 4   |
| 7   | 14, 15 | `/create-theme`               | En «Live preview», elige «Data and overlays». Abre «Actions for INV-1042» → «Edit». En «Status», `Intro` para abrir la lista. `Escape`, y otra vez `Escape`.                                           | El primer `Escape` cierra solo la lista; el segundo, el diálogo. El foco vuelve a «Actions for INV-1042».                                                                                              | 4   |
| 8   | 11     | `/docs/components/toast`      | Pulsa «Success», espera tres segundos y pulsa «Error».                                                                                                                                                 | «Copied to clipboard» se dice al terminar la voz en curso; «Could not save» la interrumpe. Cada uno, una sola vez, y el foco sigue en el botón.                                                        | 2   |
| 9   | 28     | `/docs/components/input-otp`  | `Tab` hasta el campo. Escribe `123`, borra uno, y pega `123456` (cópialo antes).                                                                                                                       | Un único campo de texto, no seis. Se leen los dígitos al escribir y al borrar. Pegar rellena todo.                                                                                                     | 2   |
| 10  | 13     | `/create-theme`               | En «Live preview», elige «Settings form». Recorre todo con `Tab`. Vacía «Billing email», pulsa «Save changes», vuelve al campo, escribe `a@b.co`, marca «I accept the data processing terms» y guarda. | Se llega a todos los campos. Al volver, «Enter a valid email address.» se lee como descripción. Al guardar bien, «Settings saved» se anuncia una vez, sin mover el foco.                               | 3   |

## Registrar

Copia una línea por fila. FAIL basta con que falle una parte: escribe cuál y lo que se oyó.

```text
Fila / componente:
Fecha, quién:
Entorno: macOS __, Safari __, VoiceOver de esa versión de macOS
Build: ng-primitives, paquete, @voltui/components __
Ruta: https://voltui.dev/__
Pasos (si cambiaste algo):
Oído, palabra por palabra:
Resultado: PASS / FAIL
Sin cubrir:
```

## Lo que esta sesión no cubre

- El motor Quartz: repite las mismas páginas de `/docs/components/` con `?backend=quartz` al final de la dirección.
- NVDA con Firefox y TalkBack con Chrome.
- La fila 25 completa (Combobox dentro de un campo con etiqueta) y las filas que no aparecen en la tabla.
