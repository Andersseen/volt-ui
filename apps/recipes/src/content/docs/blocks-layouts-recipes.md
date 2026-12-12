---
title: Blocks, layouts, patterns and starters
description: How a block, a layout, a pattern and a starter differ, and when to reach for each.
group: Concepts
order: 1
---

|             | Answers                               | You get                                      | Example                                 |
| ----------- | ------------------------------------- | -------------------------------------------- | --------------------------------------- |
| **Block**   | "I need this section on my page."     | A styled section to adapt                    | Hero, pricing, footer                   |
| **Layout**  | "I need the shape of this screen."    | A shell with slots for your own screens      | Admin dashboard, settings               |
| **Pattern** | "How do I make this behave?"          | A working interaction to connect to your app | Settings form, async search, data table |
| **Starter** | "I need a whole application or site." | Several files, routes and demo content       | Admin application, product website      |

A block is **finished**: paste it and ship. A layout is a **skeleton**: paste it and fill it, which is why layouts carry no brand. A pattern is chosen for the **behaviour** it demonstrates. A starter assembles blocks, layouts and patterns into routes you adapt.

**Recipes** is the name of the whole site. Command-line identifiers keep their original form (`recipes/async-search`), so an installed copy never changes name.

## A pattern, live

This is the asynchronous search pattern running inside the documentation, exactly as it appears on its own page:

::demo[async-search]

Its source, tests and install command are on the [Async search](/patterns/async-search) page.

## Where the components are documented

Recipes never repeats a component's API. Each entry links to the components it is built from on [voltui.dev](https://voltui.dev/docs/components).
