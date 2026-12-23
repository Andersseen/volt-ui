import type { PlainTranslationKey } from '@shared/i18n/i18n';
import type { PreviewFrame } from './preview-frame';

/**
 * The layouts catalog.
 *
 * A layout is the arrangement, not the product. Where navigation lives, what the content
 * area is responsible for, which Volt components fit each slot — with styling kept to the
 * theme's own tokens so that dropping your screens in does not start with unpicking
 * someone else's decoration.
 *
 * That is the whole difference from a block, and it is worth being strict about it. A
 * block is a finished section you paste and ship; a layout is a skeleton you paste and
 * fill. The same subject can be both — see `login`, which exists here as a bare centred
 * form and could exist in the blocks gallery as a branded one — and the two should not
 * drift toward each other, because a layout with a brand on it is useless to everyone
 * whose brand is different.
 */
export interface LayoutMetadata {
  /** Route segment under `/layouts/`. */
  readonly slug: string;
  readonly path: string;
  readonly labelKey: PlainTranslationKey;
  readonly category: LayoutCategory['id'];
  /** One line for the sidebar and the gallery card. */
  readonly taglineKey: PlainTranslationKey;
  /** The arrangement in words, for the visitor deciding whether this is their shape. */
  readonly structureKey: PlainTranslationKey;
  /** Volt components the layout is assembled from, linked back to their own docs. */
  readonly atoms: readonly LayoutAtom[];
  /** How its card frames it; `DEFAULT_FRAME` when left out. */
  readonly frame?: PreviewFrame;
}

export interface LayoutAtom {
  readonly name: string;
  readonly path: string;
}

export interface LayoutCategory {
  readonly id: string;
  readonly labelKey: PlainTranslationKey;
}

export const LAYOUT_CATEGORIES: readonly LayoutCategory[] = [
  { id: 'shells', labelKey: 'layouts.categories.shells.label' },
  { id: 'account', labelKey: 'layouts.categories.account.label' },
  { id: 'productivity', labelKey: 'layouts.categories.productivity.label' },
  { id: 'auth', labelKey: 'layouts.categories.auth.label' },
];

const atom = (name: string, slug: string): LayoutAtom => ({
  name,
  path: `/docs/components/${slug}`,
});

export const LAYOUTS: readonly LayoutMetadata[] = [
  {
    slug: 'admin-dashboard',
    path: '/layouts/admin-dashboard',
    labelKey: 'layouts.items.adminDashboard.label',
    category: 'shells',
    taglineKey: 'layouts.items.adminDashboard.tagline',
    structureKey: 'layouts.items.adminDashboard.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltSidebar', 'sidebar'),
      atom('VoltCard', 'card'),
      atom('VoltTable', 'table'),
      atom('VoltAvatar', 'avatar'),
      atom('VoltBadge', 'badge'),
    ],
  },
  {
    slug: 'top-nav',
    path: '/layouts/top-nav',
    labelKey: 'layouts.items.topNav.label',
    category: 'shells',
    taglineKey: 'layouts.items.topNav.tagline',
    structureKey: 'layouts.items.topNav.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltNavigationMenu', 'navigation-menu'),
      atom('VoltAvatar', 'avatar'),
      atom('VoltCard', 'card'),
      atom('VoltButton', 'button'),
    ],
  },
  {
    slug: 'analytics',
    path: '/layouts/analytics',
    labelKey: 'layouts.items.analytics.label',
    category: 'shells',
    taglineKey: 'layouts.items.analytics.tagline',
    structureKey: 'layouts.items.analytics.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltCard', 'card'),
      atom('VoltSelect', 'select'),
      atom('VoltTabs', 'tabs'),
      atom('VoltProgress', 'progress'),
    ],
  },
  {
    slug: 'sidebar',
    path: '/layouts/sidebar',
    labelKey: 'layouts.items.sidebar.label',
    category: 'shells',
    taglineKey: 'layouts.items.sidebar.tagline',
    structureKey: 'layouts.items.sidebar.structure',
    frame: { fit: 'crop', width: 1060 },
    atoms: [atom('VoltSidebar', 'sidebar'), atom('VoltAvatar', 'avatar')],
  },
  {
    slug: 'settings',
    path: '/layouts/settings',
    labelKey: 'layouts.items.settings.label',
    category: 'account',
    taglineKey: 'layouts.items.settings.tagline',
    structureKey: 'layouts.items.settings.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltInput', 'input'),
      atom('VoltSwitch', 'switch'),
      atom('VoltSelect', 'select'),
      atom('VoltSeparator', 'separator'),
    ],
  },
  {
    slug: 'profile',
    path: '/layouts/profile',
    labelKey: 'layouts.items.profile.label',
    category: 'account',
    taglineKey: 'layouts.items.profile.tagline',
    structureKey: 'layouts.items.profile.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltAvatar', 'avatar'),
      atom('VoltTabs', 'tabs'),
      atom('VoltCard', 'card'),
      atom('VoltBadge', 'badge'),
    ],
  },
  {
    slug: 'kanban',
    path: '/layouts/kanban',
    labelKey: 'layouts.items.kanban.label',
    category: 'productivity',
    taglineKey: 'layouts.items.kanban.tagline',
    structureKey: 'layouts.items.kanban.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [atom('VoltCard', 'card'), atom('VoltAvatar', 'avatar'), atom('VoltBadge', 'badge')],
  },
  {
    slug: 'chat',
    path: '/layouts/chat',
    labelKey: 'layouts.items.chat.label',
    category: 'productivity',
    taglineKey: 'layouts.items.chat.tagline',
    structureKey: 'layouts.items.chat.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltAvatar', 'avatar'),
      atom('VoltInput', 'input'),
      atom('VoltButton', 'button'),
      atom('VoltBadge', 'badge'),
    ],
  },
  {
    slug: 'login',
    path: '/layouts/login',
    labelKey: 'layouts.items.login.label',
    category: 'auth',
    taglineKey: 'layouts.items.login.tagline',
    structureKey: 'layouts.items.login.structure',
    frame: { fit: 'crop', width: 1060 },
    atoms: [
      atom('VoltFormField', 'form-field'),
      atom('VoltInput', 'input'),
      atom('VoltCheckbox', 'checkbox'),
      atom('VoltButton', 'button'),
    ],
  },
  {
    slug: 'sign-up',
    path: '/layouts/sign-up',
    labelKey: 'layouts.items.signUp.label',
    category: 'auth',
    taglineKey: 'layouts.items.signUp.tagline',
    structureKey: 'layouts.items.signUp.structure',
    frame: { fit: 'crop', width: 1130 },
    atoms: [
      atom('VoltFormField', 'form-field'),
      atom('VoltInput', 'input'),
      atom('VoltCheckbox', 'checkbox'),
      atom('VoltButton', 'button'),
    ],
  },
];

export const LAYOUT_GROUPS = LAYOUT_CATEGORIES.map(category => ({
  headingKey: category.labelKey,
  layouts: LAYOUTS.filter(layout => layout.category === category.id),
})).filter(group => group.layouts.length > 0);

/** See `blockBySlug`: throws, because the only callers write the slug next to the import. */
export function layoutBySlug(slug: string): LayoutMetadata {
  const layout = LAYOUTS.find(entry => entry.slug === slug);

  if (!layout) {
    throw new Error(`Unknown layout: ${slug}`);
  }

  return layout;
}
