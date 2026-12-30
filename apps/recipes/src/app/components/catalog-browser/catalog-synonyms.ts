/**
 * What people type for things the catalog calls something else, in the three languages of the site.
 *
 * The listing matches the name, summary, category, slug and component names. Those are written in
 * one voice, so someone looking for "precio" on the English page, or "testimonio" where the
 * category is called "Social proof", found nothing. Each group is one idea: any of its `words`
 * also finds the entries that contain one of its `finds`, which are the English terms of slugs and
 * component names and so exist whatever language is on screen.
 *
 * Not interface copy: nobody reads these, so they are not Glossa keys.
 */
interface SynonymGroup {
  readonly words: readonly string[];
  readonly finds: readonly string[];
}

export const SYNONYMS: readonly SynonymGroup[] = [
  {
    words: ['price', 'plan', 'tariff', 'precio', 'tarifa', 'ціна', 'ціни', 'тариф'],
    finds: ['pricing'],
  },
  {
    words: ['table', 'tabla', 'listado', 'таблиця', 'список'],
    finds: ['table', 'orders', 'pricing-compare'],
  },
  {
    words: ['menu', 'navigation', 'navegación', 'меню', 'навігація'],
    finds: ['navbar', 'sidebar', 'top-nav', 'section-nav', 'navigationmenu'],
  },
  {
    words: [
      'testimonial',
      'review',
      'quote',
      'testimonio',
      'opinión',
      'reseña',
      'відгук',
      'цитата',
    ],
    finds: ['testimonial'],
  },
  {
    words: ['form', 'formulario', 'форма'],
    finds: ['form', 'contact', 'login', 'waitlist', 'newsletter'],
  },
  {
    words: ['signin', 'login', 'password', 'acceso', 'contraseña', 'sesión', 'вхід', 'пароль'],
    finds: ['login', 'auth'],
  },
  {
    words: ['footer', 'pie', 'підвал', 'футер'],
    finds: ['footer'],
  },
  {
    words: ['cover', 'banner', 'portada', 'обкладинка'],
    finds: ['hero'],
  },
  {
    words: ['header', 'cabecera', 'encabezado', 'заголовок', 'шапка'],
    finds: ['header', 'navbar'],
  },
  {
    words: ['dashboard', 'panel', 'metrics', 'métricas', 'gráfico', 'панель', 'графік'],
    finds: ['dashboard', 'analytics', 'stats'],
  },
  {
    words: [
      'gallery',
      'image',
      'photo',
      'galería',
      'imagen',
      'foto',
      'галерея',
      'зображення',
      'фото',
    ],
    finds: ['gallery', 'rail', 'photo'],
  },
  {
    words: ['question', 'faq', 'pregunta', 'питання'],
    finds: ['faq', 'accordion'],
  },
  {
    words: ['search', 'buscar', 'búsqueda', 'buscador', 'пошук'],
    finds: ['search', 'command'],
  },
  {
    words: [
      'modal',
      'dialog',
      'popup',
      'overlay',
      'lightbox',
      'diálogo',
      'ventana',
      'emergente',
      'модальне',
      'діалог',
      'вікно',
    ],
    finds: ['dialog', 'sheet', 'command'],
  },
];
