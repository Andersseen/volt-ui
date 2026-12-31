import type { PlainTranslationKey } from '@shared/i18n/i18n';
import { COMPONENT_GROUPS } from '../component-metadata';
import { COMPONENT_SEARCH_TERMS } from '../component-search';
import { GUIDE_SIDEBAR } from '../docs-sidebar';
import type { SearchPage } from './site-search';

/** Words people type for a guide, in the three languages of the site. */
const GUIDE_TERMS: Readonly<Record<string, readonly string[]>> = {
  '/docs/introduction': ['overview', 'about', 'que es', 'acerca de', 'огляд', 'про проєкт'],
  '/docs/quickstart': [
    'install',
    'installation',
    'setup',
    'getting started',
    'npm',
    'cli',
    'tailwind',
    'instalar',
    'instalacion',
    'empezar',
    'встановити',
    'встановлення',
    'початок',
  ],
  '/docs/themes': [
    'theme',
    'dark mode',
    'colors',
    'palette',
    'tema',
    'modo oscuro',
    'colores',
    'темний режим',
    'кольори',
    'палітра',
  ],
  '/docs/customization': [
    'tokens',
    'css variables',
    'styles',
    'estilos',
    'variables',
    'стилі',
    'змінні',
  ],
  '/docs/versioning': [
    'semver',
    'stability',
    'releases',
    'estabilidad',
    'versiones',
    'стабільність',
    'версії',
  ],
  '/docs/roadmap': ['plans', 'future', 'planes', 'futuro', 'плани'],
  '/docs/migration-notes': [
    'upgrade',
    'breaking changes',
    'actualizar',
    'migrar',
    'оновити',
    'міграція',
  ],
  '/docs/mcp': ['ai', 'claude', 'cursor', 'copilot', 'agent', 'ia', 'agente', 'ші', 'агент'],
  '/docs/ai-skill': ['ai', 'claude', 'skill', 'ia', 'ші'],
  '/docs/ai-mcp': ['ai', 'model context protocol', 'server', 'ia', 'servidor', 'ші', 'сервер'],
  '/docs/ai-prompt': ['ai', 'chatgpt', 'llm', 'ia', 'ші'],
  '/create-theme': [
    'theme studio',
    'theme builder',
    'palette',
    'crear tema',
    'paleta',
    'палітра',
    'редактор теми',
  ],
};

/** The pages offered before anything is typed. */
export const START_PATHS: readonly string[] = [
  '/docs/quickstart',
  '/docs/components',
  '/docs/themes',
  '/docs/customization',
  '/docs/mcp',
  '/create-theme',
];

/** Every page a visitor can search for, from the catalogs that already draw the navigation. */
export function searchPages(t: (key: PlainTranslationKey) => string): SearchPage[] {
  const guide = (path: string, title: string): SearchPage => ({
    path,
    title,
    group: t('nav.docs'),
    description: '',
    terms: GUIDE_TERMS[path] ?? [],
  });
  return [
    ...GUIDE_SIDEBAR.flatMap(group => group.links).map(link =>
      guide(link.path, link.labelKey ? t(link.labelKey) : (link.label ?? ''))
    ),
    guide('/docs/components', t('catalog.all')),
    guide('/create-theme', t('nav.createTheme')),
    ...COMPONENT_GROUPS.flatMap(group =>
      group.components.map(component => ({
        path: component.path,
        title: component.labelKey ? t(component.labelKey) : (component.label ?? component.name),
        group: t(group.titleKey),
        description: component.descriptionKey ? t(component.descriptionKey) : '',
        terms: COMPONENT_SEARCH_TERMS[component.name] ?? [],
      }))
    ),
  ];
}
