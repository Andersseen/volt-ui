import { foldSearchText, matchesWord } from './search/search-text';
import type { ComponentMetadata, ComponentMetadataGroup } from './component-metadata';

/**
 * The words people type for a component that Volt names differently, in the three languages of the
 * site: "modal", "ventana" and "вікно" all lead to Dialog. The site search and the filter of the
 * component listing share this one list.
 *
 * Search terms, never rendered: they are matched, not shown, so every language is searched at once.
 */
export const COMPONENT_SEARCH_TERMS: Readonly<Record<string, readonly string[]>> = {
  button: ['cta', 'action', 'submit', 'link button', 'boton accion enviar', 'кнопка дія'],
  input: [
    'text field',
    'textbox',
    'field',
    'email',
    'password',
    'campo de texto',
    'correo',
    'contraseña',
    'поле',
    'пароль',
    'пошта',
  ],
  search: ['search box', 'filter', 'query', 'buscador', 'buscar', 'filtro', 'пошук', 'фільтр'],
  textarea: [
    'multiline',
    'comment',
    'text area',
    'comentario',
    'varias lineas',
    'коментар',
    'багаторядковий',
  ],
  'form-field': [
    'label',
    'hint',
    'error message',
    'validation',
    'field',
    'etiqueta',
    'validacion',
    'mensaje de error',
    'formulario',
    'мітка',
    'помилка',
    'перевірка',
    'форма',
  ],
  checkbox: ['tick', 'boolean', 'casilla', 'marcar', 'прапорець', 'галочка'],
  switch: [
    'toggle switch',
    'on off',
    'boolean',
    'interruptor',
    'activar',
    'перемикач',
    'увімкнути',
  ],
  radio: ['radio group', 'option', 'choice', 'opcion', 'eleccion', 'вибір', 'варіант'],
  select: [
    'dropdown',
    'picker',
    'options',
    'native select',
    'desplegable',
    'lista de opciones',
    'selector',
    'випадний список',
    'вибір',
  ],
  combobox: [
    'autocomplete',
    'typeahead',
    'searchable select',
    'autosuggest',
    'autocompletar',
    'sugerencias',
    'lista con busqueda',
    'автодоповнення',
    'підказки',
  ],
  'input-otp': [
    'otp',
    'pin',
    'one-time code',
    'verification code',
    '2fa',
    'codigo de verificacion',
    'codigo de un solo uso',
    'код підтвердження',
    'одноразовий код',
  ],
  'file-upload': [
    'dropzone',
    'drag and drop',
    'upload',
    'attachment',
    'subir archivo',
    'adjuntar',
    'arrastrar y soltar',
    'завантажити файл',
    'вкладення',
  ],
  slider: ['range', 'volume', 'deslizador', 'volumen', 'rango', 'повзунок', 'гучність'],
  'range-slider': [
    'min max',
    'price range',
    'two thumbs',
    'rango de precio',
    'minimo y maximo',
    'діапазон',
    'ціна',
  ],
  toggle: ['pressed', 'bold', 'toggle button', 'boton de activar', 'negrita', 'кнопка перемикання'],
  'toggle-group': [
    'segmented control',
    'button group',
    'botones agrupados',
    'control segmentado',
    'група кнопок',
  ],
  toolbar: ['action bar', 'button group', 'barra de herramientas', 'панель інструментів'],
  pagination: ['pager', 'pages', 'paginas', 'paginador', 'сторінки', 'пагінація'],
  'date-picker': [
    'calendar',
    'date',
    'datepicker',
    'fecha',
    'calendario',
    'dia',
    'дата',
    'календар',
  ],
  listbox: ['list', 'options', 'selection list', 'lista', 'seleccion', 'список', 'вибір'],
  'navigation-menu': [
    'navbar',
    'nav',
    'header menu',
    'mega menu',
    'menu de navegacion',
    'barra de navegacion',
    'навігація',
    'меню',
  ],
  tabs: ['tab', 'tabbed', 'segmented', 'pestañas', 'pestaña', 'вкладки', 'вкладка'],
  breadcrumbs: ['breadcrumb', 'path', 'trail', 'migas de pan', 'ruta', 'хлібні крихти', 'шлях'],
  dialog: [
    'modal',
    'popup',
    'lightbox',
    'confirm',
    'alert dialog',
    'ventana',
    'ventana modal',
    'emergente',
    'confirmar',
    'вікно',
    'модальне вікно',
    'підтвердження',
  ],
  drawer: [
    'sheet',
    'side panel',
    'off-canvas',
    'slide over',
    'sidebar',
    'panel lateral',
    'cajon',
    'бічна панель',
    'шухляда',
  ],
  popover: ['floating', 'flyout', 'overlay', 'ventana flotante', 'emergente', 'спливне вікно'],
  'dropdown-menu': [
    'menu',
    'context menu',
    'actions menu',
    'kebab',
    'menu desplegable',
    'menu contextual',
    'випадне меню',
    'контекстне меню',
  ],
  tooltip: ['hint', 'title', 'hover', 'ayuda emergente', 'pista', 'підказка'],
  toast: [
    'snackbar',
    'notification',
    'flash message',
    'notificacion',
    'aviso',
    'сповіщення',
    'повідомлення',
  ],
  accordion: [
    'collapse',
    'collapsible',
    'expand',
    'faq',
    'disclosure',
    'acordeon',
    'plegable',
    'preguntas frecuentes',
    'акордеон',
    'згорнути',
  ],
  avatar: [
    'profile picture',
    'user image',
    'initials',
    'foto de perfil',
    'iniciales',
    'аватар',
    'фото профілю',
  ],
  badge: [
    'chip',
    'tag',
    'pill',
    'label',
    'status',
    'etiqueta',
    'insignia',
    'estado',
    'значок',
    'мітка',
    'статус',
  ],
  card: ['panel', 'tile', 'container', 'tarjeta', 'panel', 'картка', 'панель'],
  meter: ['gauge', 'level', 'quota', 'medidor', 'nivel', 'cuota', 'рівень', 'квота'],
  progress: [
    'progress bar',
    'loading bar',
    'percentage',
    'barra de progreso',
    'carga',
    'porcentaje',
    'прогрес',
    'відсоток',
  ],
  separator: ['divider', 'hr', 'rule', 'divisor', 'linea', 'роздільник', 'лінія'],
  skeleton: [
    'placeholder',
    'shimmer',
    'loading',
    'cargando',
    'marcador de posicion',
    'заглушка',
    'завантаження',
  ],
  table: [
    'data table',
    'grid',
    'rows',
    'datagrid',
    'tabla',
    'filas',
    'datos',
    'таблиця',
    'рядки',
    'дані',
  ],
  alert: [
    'callout',
    'banner',
    'notice',
    'message',
    'aviso',
    'mensaje',
    'advertencia',
    'попередження',
    'повідомлення',
  ],
  spinner: [
    'loader',
    'loading',
    'busy',
    'cargando',
    'indicador de carga',
    'завантаження',
    'індикатор',
  ],
  'empty-state': [
    'no results',
    'zero state',
    'blank slate',
    'sin resultados',
    'vacio',
    'немає результатів',
    'порожньо',
  ],
  resizable: [
    'split pane',
    'splitter',
    'panels',
    'paneles ajustables',
    'dividir pantalla',
    'змінний розмір',
    'панелі',
  ],
  autofill: [
    'browser autofill',
    'saved address',
    'autocompletar formulario',
    'autorrelleno',
    'автозаповнення',
  ],
};

/**
 * The groups with only the components a query matches, in catalog order; empty groups drop out.
 *
 * A component matches when every word of the query appears in its translated name, description,
 * group, its slug or one of its search terms. So adding a word narrows the result, and a query in
 * the reader's language works as well as one in the library's. When nothing matches, one wrong letter
 * per word is forgiven.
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

  const matching = (typos: boolean) =>
    groups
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
          return words.every(word => matchesWord(haystack, word, typos));
        }),
      }))
      .filter(group => group.components.length > 0);

  const exact = matching(false);
  return exact.length > 0 ? exact : matching(true);
}
