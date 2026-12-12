---
title: Bloques, layouts, patrones y plantillas de inicio
description: En qué se diferencian un bloque, un layout, un patrón y una plantilla de inicio, y cuándo usar cada uno.
group: Conceptos
order: 1
---

|                         | Responde a                                   | Recibes                                       | Ejemplo                                                   |
| ----------------------- | -------------------------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| **Bloque**              | «Necesito esta sección en mi página.»        | Una sección con estilos para adaptar          | Hero, precios, pie de página                              |
| **Layout**              | «Necesito la forma de esta pantalla.»        | Un armazón con huecos para tus pantallas      | Panel de administración, ajustes                          |
| **Patrón**              | «¿Cómo hago que esto se comporte?»           | Una interacción que funciona, para conectar   | Formulario de ajustes, búsqueda asíncrona, tabla de datos |
| **Plantilla de inicio** | «Necesito una aplicación o un sitio entero.» | Varios archivos, rutas y contenido de ejemplo | Aplicación de administración, web de producto             |

Un bloque está **terminado**: pégalo y publica. Un layout es un **esqueleto**: pégalo y rellénalo, por eso no lleva marca. Un patrón se elige por el **comportamiento** que demuestra. Una plantilla de inicio reúne bloques, layouts y patrones en rutas que adaptas.

**Recipes** es el nombre de todo el sitio. Los identificadores de la línea de comandos conservan su forma original (`recipes/async-search`), así una copia instalada nunca cambia de nombre.

## Un patrón, en vivo

Este es el patrón de búsqueda asíncrona funcionando dentro de la documentación, igual que en su propia página:

::demo[async-search]

Su código, pruebas y comando de instalación están en la página de [Búsqueda asíncrona](/es/patterns/async-search).

## Dónde se documentan los componentes

Recipes nunca repite la API de un componente. Cada entrada enlaza a los componentes con los que está hecha en [voltui.dev](https://voltui.dev/docs/components).
