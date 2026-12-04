# Volt UI component catalog

Generated from the component metadata; the MCP `find_components` tool returns the same facts
live. Every component is stable unless marked otherwise.

## Forms & Inputs

- **Button** (`button`) — Triggers an action or navigates. Use the `voltButton` attribute on a native `<button>` or `<a>`, or the `<volt-button>` element. Not for: A link to another page that is not styled as an action: use a plain anchor.
- **Input** (`input`) — A single-line text field styled for Volt, with size and validation-state variants. Works with Angular forms. Not for: A choice from a list: use Select, Combobox or Radio.
- **Search** (`search`) — A search field wrapper with an icon slot and a clear button around a native input. Not for: Searching a server-backed list for a value: use Combobox with manual filtering.
- **Autofill** (`autofill`) — A directive that reports when the browser autofills an input, so styles and state can react.
- **Textarea** (`textarea`) — A multi-line text field with variant, size, state and resize options.
- **Checkbox** (`checkbox`) — A checked, unchecked or indeterminate toggle that works with Angular forms. Not for: A setting that takes effect immediately: use Switch.
- **Radio** (`radio`) — A group of mutually exclusive options. Not for: More than a handful of options: use Select.
- **Switch** (`switch`) — An on/off control for a setting that takes effect immediately. Not for: A choice submitted with a form or an "I agree": use Checkbox.
- **Form Field** (`form-field`) — Groups a control with its label, hint and error message and wires them together without hand-written ids. Not for: Anything that is not a labelled form control.
- **Select** (`select`) — A custom listbox-based select with single and multiple selection, plus a styled native `<select>` directive. Not for: A short fixed list where a native control is enough: use the native select directive. A list the user searches by typing or that comes from a server: use Combobox.
- **Slider** (`slider`) — Selects a single number in a range. Not for: A low–high pair: use Range Slider.
- **Range Slider** (`range-slider`) — Selects a low and a high value in a range. Not for: A single number: use Slider.
- **Input OTP** (`input-otp`) — A segmented one-time-password field with paste support and a completion event.
- **File Upload** (`file-upload`) — A file picker directive and a drag-and-drop dropzone that report selected and rejected files.
- **Combobox** (`combobox`) — A text input with a filterable popup list. Supports local filtering, manual (server-side) filtering, loading state and multiple selection. Not for: A fixed list the application only needs a native select for. Choosing a command: use Dropdown Menu.

## Display

- **Badge** (`badge`) — A small label for status, counts or categories. Not for: A full sentence of status: use text or Alert.
- **Card** (`card`) — A surface that groups related content with optional header, content and footer parts.
- **Avatar** (`avatar`) — A user image with a fallback (usually initials).
- **Separator** (`separator`) — A horizontal or vertical divider.
- **Accordion** (`accordion`) — Vertically stacked sections that expand and collapse. Not for: Switching between mutually exclusive views: use Tabs.
- **Progress** (`progress`) — Shows how far a task has advanced, or that one is running when the value is unknown. Not for: A measured quantity within a known range (disk usage): use Meter.
- **Meter** (`meter`) — A gauge for a value within a known range, such as disk usage. Not for: Progress toward completion: use Progress.
- **Skeleton** (`skeleton`) — A placeholder that mimics content while it loads. Not for: An unknown-duration wait with no shape: use Spinner.
- **Table** (`table`) — Styled table parts for tabular data: header, body, footer, rows, cells and caption. Not for: Sorting, filtering, paging and selection logic: that belongs to the application.
- **Alert** (`alert`) — A callout for information, success, warnings or errors that sits in the page flow. Not for: A transient "saved" confirmation: use Toast.
- **Spinner** (`spinner`) — An indeterminate loading indicator in three sizes. Not for: Content with a known layout: use Skeleton.
- **Empty State** (`empty-state`) — A placeholder for an empty collection or a search with no results, with room for an action. Not for: An error or warning about the page: use Alert.

## Controls

- **Toggle** (`toggle`) — A two-state button that stays pressed, such as bold in a text editor. Not for: An on/off setting: use Switch. A value in a form: use Checkbox.
- **Toggle Group** (`toggle-group`) — A set of toggles with single or multiple selection. Not for: Switching between views of a page: use Tabs.
- **Pagination** (`pagination`) — Page navigation with first/previous/next/last controls and numbered pages. Not for: Endless lists that load as you scroll.
- **Date Picker** (`date-picker`) — A calendar for choosing a single date or a date range, with min/max and disabled-date rules.
- **Listbox** (`listbox`) — An always-visible list of options with single or multiple selection. Not for: A value inside a form that collapses after choosing: use Select.
- **Toolbar** (`toolbar`) — A container that groups related controls into one tab stop with arrow-key navigation.

## Overlays

- **Tooltip** (`tooltip`) — A short hint shown on hover or keyboard focus. Not for: Essential information, or anything interactive: put it on the page or use Popover.
- **Dialog** (`dialog`) — A modal window. Open it from a trigger, control it with `[(open)]`, or open it from code and await the result with `VoltDialogService`. Not for: Content that does not need a decision: use a Popover or inline content. A secondary panel or small-screen navigation: use Drawer.
- **Drawer** (`drawer`) — A modal panel that slides in from an edge of the screen. Not for: A decision that must block the page: use Dialog.
- **Popover** (`popover`) — A floating panel anchored to a trigger, for rich, non-modal content. Not for: A hint that only names a control: use Tooltip. A command list: use Dropdown Menu.
- **Dropdown Menu** (`dropdown-menu`) — A menu of actions opened from a trigger, with labels, separators and submenus. Not for: Choosing a value for a field: use Select.
- **Toast** (`toast`) — Short, transient notifications raised from code with `VoltToastService`. Not for: An error the user must read or act on: use Alert or a Dialog.

## Navigation

- **Tabs** (`tabs`) — Switches between related panels, one visible at a time. Not for: Navigation where the URL owns the selection (deep links, middle-click): use real anchors. Panels that are really separate pages.
- **Navigation Menu** (`navigation-menu`) — A site navigation bar whose items can open rich submenu panels. Not for: Persistent application chrome with sections: use Sidebar.
- **Breadcrumbs** (`breadcrumbs`) — Shows the path to the current page.

## Layout

- **Resizable** (`resizable`) — Panels separated by draggable, keyboard-operable handles.
- **Sidebar** (`sidebar`) — A collapsible application sidebar with header, groups, items and footer. Not for: A top-level menu with flyout content: use Navigation Menu.

## Foundations

- **Theme** (`theme`) — Colour and style presets and the functions that apply them: provideVoltTheme at bootstrap, applyVoltTheme at runtime. Not for: Restyling one component: use its variants or `class`.
