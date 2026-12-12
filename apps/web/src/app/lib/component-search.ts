import type { ComponentMetadata, ComponentMetadataGroup } from './component-metadata';

/**
 * The words developers type for a component that Volt names differently.
 *
 * Search terms, never rendered: they are matched, not shown, so they stay in English with the
 * component names (which are English in every locale). Someone looking for a "modal" should land
 * on Dialog without knowing the library's vocabulary first.
 */
export const COMPONENT_SEARCH_TERMS: Readonly<Record<string, readonly string[]>> = {
  button: ['cta', 'action', 'submit', 'link button'],
  input: ['text field', 'textbox', 'field', 'email', 'password'],
  search: ['search box', 'filter', 'query'],
  textarea: ['multiline', 'comment', 'text area'],
  'form-field': ['label', 'hint', 'error message', 'validation', 'field'],
  checkbox: ['tick', 'boolean'],
  switch: ['toggle switch', 'on off', 'boolean'],
  radio: ['radio group', 'option', 'choice'],
  select: ['dropdown', 'picker', 'options', 'native select'],
  combobox: ['autocomplete', 'typeahead', 'searchable select', 'autosuggest'],
  'input-otp': ['otp', 'pin', 'one-time code', 'verification code', '2fa'],
  'file-upload': ['dropzone', 'drag and drop', 'upload', 'attachment'],
  slider: ['range', 'volume'],
  'range-slider': ['min max', 'price range', 'two thumbs'],
  toggle: ['pressed', 'bold', 'toggle button'],
  'toggle-group': ['segmented control', 'button group'],
  toolbar: ['action bar', 'button group'],
  pagination: ['pager', 'pages'],
  'date-picker': ['calendar', 'date', 'datepicker'],
  listbox: ['list', 'options', 'selection list'],
  'navigation-menu': ['navbar', 'nav', 'header menu', 'mega menu'],
  tabs: ['tab', 'tabbed', 'segmented'],
  breadcrumbs: ['breadcrumb', 'path', 'trail'],
  dialog: ['modal', 'popup', 'lightbox', 'confirm', 'alert dialog'],
  drawer: ['sheet', 'side panel', 'off-canvas', 'slide over', 'sidebar'],
  popover: ['floating', 'flyout', 'overlay'],
  'dropdown-menu': ['menu', 'context menu', 'actions menu', 'kebab'],
  tooltip: ['hint', 'title', 'hover'],
  toast: ['snackbar', 'notification', 'flash message'],
  accordion: ['collapse', 'collapsible', 'expand', 'faq', 'disclosure'],
  avatar: ['profile picture', 'user image', 'initials'],
  badge: ['chip', 'tag', 'pill', 'label', 'status'],
  card: ['panel', 'tile', 'container'],
  meter: ['gauge', 'level', 'quota'],
  progress: ['progress bar', 'loading bar', 'percentage'],
  separator: ['divider', 'hr', 'rule'],
  skeleton: ['placeholder', 'shimmer', 'loading'],
  table: ['data table', 'grid', 'rows', 'datagrid'],
  alert: ['callout', 'banner', 'notice', 'message'],
  spinner: ['loader', 'loading', 'busy'],
  'empty-state': ['no results', 'zero state', 'blank slate'],
  resizable: ['split pane', 'splitter', 'panels'],
};

/** Case- and accent-insensitive, so "dialogo" finds "Diálogo" and "MODAL" finds "modal". */
export function foldSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * The groups with only the components a query matches, in catalog order; empty groups drop out.
 *
 * A component matches when every word of the query appears in its translated name, description,
 * group, its slug or one of its search terms. So adding a word narrows the result, and a query in
 * the reader's language works as well as one in the library's.
 */
export function filterComponentGroups(
  groups: readonly ComponentMetadataGroup[],
  query: string,
  describe: (
    component: ComponentMetadata,
    group: ComponentMetadataGroup
  ) => { name: string; description: string; group: string }
): ComponentMetadataGroup[] {
  const words = foldSearchText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...groups];

  return groups
    .map(group => ({
      ...group,
      components: group.components.filter(component => {
        const { name, description, group: groupName } = describe(component, group);
        const haystack = foldSearchText(
          [
            name,
            description,
            groupName,
            component.name,
            component.name.replaceAll('-', ' '),
            ...(COMPONENT_SEARCH_TERMS[component.name] ?? []),
          ].join(' ')
        );
        return words.every(word => haystack.includes(word));
      }),
    }))
    .filter(group => group.components.length > 0);
}
