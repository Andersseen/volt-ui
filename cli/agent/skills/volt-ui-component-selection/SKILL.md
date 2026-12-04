---
name: volt-ui-component-selection
description: >
  Choose the right Volt UI component for a responsibility: Button vs link, NativeSelect vs Select
  vs Combobox, Checkbox vs Switch vs Toggle, Tabs vs route navigation, Dialog vs Drawer vs
  Popover, Alert vs Toast, Spinner vs Skeleton, Sidebar vs NavigationMenu. Use when two or more
  components could fit.
---

# Choosing a Volt component

This is a responsibility map, not an API reference. For exact selectors and inputs ask the MCP
server (`find_components`, then `get_component`).

## The distinctions that matter

**Actions**

- **Button vs link.** An action that changes state is a `<button voltButton>`. Navigation is
  `<a voltButton routerLink>` — styled like a button, still a link. Never a button in a link.

**Forms and selection**

- **NativeSelect vs Select vs Combobox.** Fixed short list and a native control is fine →
  `NativeSelect` (an attribute on a real `<select>`). Custom-rendered options, groups, multiple →
  `Select`. The user searches by typing, or the list is long or remote → `Combobox`; remote data
  uses `filterMode="manual"` and the app owns the request.
- **Checkbox vs Switch vs Toggle.** A value submitted with a form, or "I agree" → `Checkbox`. An
  immediate on/off setting that takes effect now → `Switch`. A pressed state of a tool (bold) →
  `Toggle`; one of several tools → `ToggleGroup`.
- **Radio vs Select.** Few options that should all be visible → `Radio`; many → `Select`.
- **Slider vs RangeSlider.** One number vs a low–high pair.

**Navigation**

- **Tabs vs route navigation.** Tabs switch panels of one view and own the selection. When the URL
  owns the selection (deep links, middle-click), use real anchors, not `Tabs`.
- **Sidebar vs NavigationMenu.** `Sidebar` is application chrome (a persistent region).
  `NavigationMenu` is a top-level menu with flyout content.
- **Pagination vs infinite scroll.** `Pagination` for page-addressable lists.

**Feedback**

- **Alert vs Toast.** `Alert` is part of the page and stays until the condition clears. `Toast` is
  transient confirmation of something that already happened.
- **Spinner vs Skeleton.** Unknown duration, no shape → `Spinner`. Content with a known layout →
  `Skeleton`.
- **Badge vs status text.** A short label or count → `Badge`; a sentence → text.

**Overlays**

- **Dialog vs Drawer vs Popover.** Needs a decision, blocks the page → `Dialog`. Secondary panel or
  navigation on a small screen → `Drawer`. Small contextual content anchored to a control →
  `Popover`. A hint that names a control → `Tooltip` (never the only way to learn something).
- **Dropdown Menu vs Select.** Commands vs choosing a value.

**Display**

- **Table vs an application data table.** Volt's `Table` is styled markup. Sorting, filtering,
  paging and selection logic belongs to the application (see the data-table recipe).

## Sections and workflows

A hero, pricing table, app shell or data table is a **composition** of these atoms, not one of them.
Ask `find_compositions` for a Recipes block, layout or pattern before assembling it; there is no
`VoltDataTable` or `VoltSettingsForm`, and you should not invent one.

## Do not use when

- **Combobox**: the app only needs a native fixed list (`NativeSelect`).
- **Dialog**: the content is not a decision — a Popover or inline content is lighter.
- **Tooltip**: the text is essential; put it on the page.
- **Toast**: the user must act on it or it carries an error they must read; use `Alert` or a Dialog.
- **Tabs**: the panels are separate pages.

## Every component

Ask `find_components` with the intent; it returns the live summary, `notFor`, neighbours and a
confidence. Without the MCP server, read [reference/catalog.md](reference/catalog.md) (one line per
component) instead of guessing a name.

<!-- volt:digest:start -->

- Action that changes state → Button; navigation → `<a voltButton routerLink>`; never a button inside a link.
- Fixed short list → NativeSelect; custom options/groups → Select; searchable or remote → Combobox (`filterMode="manual"`, the app owns the request).
- Form value / consent → Checkbox; immediate setting → Switch; tool pressed state → Toggle/ToggleGroup.
- Decision that blocks → Dialog; secondary panel → Drawer; anchored contextual content → Popover; hint → Tooltip (never the only copy).
- Persistent page feedback → Alert; transient confirmation → Toast; unknown wait → Spinner; known layout → Skeleton.

<!-- volt:digest:end -->
