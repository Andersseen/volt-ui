/**
 * What each Recipes composition is for, in English, for tools: the `volt composition` CLI (through
 * the registry scripts/generate-compositions.mjs writes), the MCP server (`find_compositions`) and
 * the agent skills. The Recipes pages show their own translated copy from Glossa; this is the
 * terminal and agent wording, like the Storybook guides.
 *
 * scripts/generate-compositions.mjs fails when a catalog entry has no purpose here, or when an
 * entry here names a composition the catalog does not have.
 *
 * No imports: the MCP server and Node scripts (type stripping) both load this file.
 */

export interface PatternGuide {
  readonly purpose: string;
  readonly useWhen: string;
  /** State the consumer owns; Volt components own none of it. */
  readonly consumerState: readonly string[];
  /** The one function to replace with the application's service. */
  readonly connect: string;
  readonly loadingAndErrors: string;
}

/** The workflow patterns: what they solve, and the line between Volt and the application. */
export const PATTERN_GUIDES: Readonly<Record<string, PatternGuide>> = {
  'settings-form': {
    purpose:
      'A settings form with validation, exactly one in-flight save, and recovery that never loses what the user typed.',
    useWhen:
      'Editing a saved record (profile, preferences) that is loaded, changed and saved as a whole.',
    consumerState: [
      'the FormGroup and its validators',
      'the last saved values (the baseline that defines "unsaved changes")',
      'the pending flag and the last result (saved / failed message)',
    ],
    connect:
      'Replace `fakeSave` or pass your own `(value) => Promise<Settings>` to the `[save]` input; the resolved value becomes the new baseline.',
    loadingAndErrors:
      'Save and Cancel use aria-disabled while a save is pending so focus is kept; failure keeps the input and a second Save retries; input typed during a save stays as unsaved.',
  },
  'async-search': {
    purpose:
      'Server-side search with a combobox: debounced queries, latest-response-wins, selection kept by id.',
    useWhen:
      'The server decides what matches (search by email, alias, remote index), not a list already in memory.',
    consumerState: [
      'the query, results, loading and error signals',
      'the request ticket that discards stale responses',
      'the selected item, kept separately from the result list',
    ],
    connect:
      'Replace `fakeSearch` or pass your own `(query) => Promise<Person[]>` to `[search]`. Keep `filterMode="manual"` so Volt does not re-filter server results.',
    loadingAndErrors:
      'The combobox shows loading and empty text; a failed search shows an alert with Retry and keeps the current selection.',
  },
  'data-table': {
    purpose:
      'A data table with sort, filter, pagination and every state: first load, reload, empty dataset, no match, error.',
    useWhen:
      'A paged list fetched from a service. There is no VoltDataTable on purpose: the behaviour is a few signals you own.',
    consumerState: [
      'query (filter, sort, direction, page, page size)',
      'the current page of rows and the total counts',
      'loading and error',
    ],
    connect:
      'Replace `fakeFetch` with your `(query) => Promise<InvoicePage>`; keep the request shape (query, sort, page).',
    loadingAndErrors:
      'Skeleton rows on first load, previous rows dimmed with aria-busy while reloading, separate empty states for "no data" and "no match", and an alert with Retry on failure.',
  },
  'live-playground': {
    purpose:
      'Controls, state, live preview and generated code that cannot disagree, from one signal.',
    useWhen: 'An in-app configurator or documentation playground for one component.',
    consumerState: ['the settings signal the preview and the code are computed from'],
    connect:
      'Nothing to connect: it is local state. Add a control by adding a field to the settings signal.',
    loadingAndErrors: 'No asynchronous work.',
  },
  'component-explorer': {
    purpose: 'Pick a component, a variant and a state; see it working and copy the matching code.',
    useWhen: 'A small internal catalog of the components your product uses.',
    consumerState: ['the selected component, variant and state'],
    connect: 'Nothing to connect: add a component with one entry, one @case and one usage branch.',
    loadingAndErrors: 'No asynchronous work; the spinner example only shows a loading state.',
  },
  'section-nav': {
    purpose:
      'A scroll-spy section navigation: native `#id` links, the section on screen highlighted, arrow keys between links.',
    useWhen: 'A long page split into anchored sections (settings, documentation, a report).',
    consumerState: ['the list of sections and the active one'],
    connect:
      'Give it your sections and the sticky header height (`offset`); one IntersectionObserver tracks them in the browser.',
    loadingAndErrors: 'No asynchronous work.',
  },
};

/** One line per block and layout, keyed by catalog id. Patterns use `PATTERN_GUIDES[slug].purpose`. */
export const COMPOSITION_PURPOSES: Readonly<Record<string, string>> = {
  'blocks/navbar-marketing':
    'Marketing navigation: brand, links and one call to action, with a disclosure menu on small screens.',
  'blocks/navbar-app':
    'Application top bar: workspace, destinations, contextual actions and the signed-in account in one compact bar.',
  'blocks/page-header':
    'Page header with breadcrumbs, title, description and wired actions for dashboards, settings and detail pages.',
  'blocks/header-editorial':
    'Editorial header: category, title, standfirst and metadata for articles, guides and case studies.',
  'blocks/footer-compact':
    'Compact footer: brand, ownership line and links on one row, wrapping cleanly on narrow screens.',
  'blocks/footer-curtain':
    'A footer revealed behind the page as it lifts away like a curtain (static with reduced motion).',
  'blocks/hero': 'Centred hero with a spotlight that follows the pointer.',
  'blocks/hero-split':
    'Split hero: copy on the left, a live product panel on the right, tilted toward the reader.',
  'blocks/hero-rail':
    'Hero with a tall photo and a strip of thumbnails beside the headline and two calls to action.',
  'blocks/hero-product':
    'Centred hero whose preview is a working product: filter, tick tasks and watch the progress move.',
  'blocks/hero-install':
    'Library hero that ends in the install command for the visitor’s package manager, one click from the clipboard.',
  'blocks/hero-glyphs':
    'Headline over a field of code glyphs that settles towards the bottom edge.',
  'blocks/particle-wave':
    'Decorative section background: ribbons of particles that swell slowly across it.',
  'blocks/light-threads':
    'Decorative section background: threads of light converging on one point, in SVG and CSS.',
  'blocks/glyph-field': 'Decorative grid of code glyphs that lights up around the pointer.',
  'blocks/bento': 'Asymmetric feature grid where each card lights its own border under the cursor.',
  'blocks/feature-showcase':
    'Features: one large capability and three supporting ones, each drawn the way its content needs.',
  'blocks/scroll-story':
    'Steps that stack as you scroll, in plain CSS — an ordinary list on small screens and with reduced motion.',
  'blocks/service-panels':
    'Three service cards in a row: one open with its description, two folded to their titles.',
  'blocks/swap-story':
    'Chapters that alternate sides, with one photo that follows the reader down the page.',
  'blocks/gallery-tabs':
    'Photo gallery with a tab per category, a featured photo that opens full size, and thumbnails.',
  'blocks/source-preview':
    'A configuration beside the component it produces, both read from one value so they cannot disagree.',
  'blocks/feature-tour':
    'Guided feature tour: the explanation on one side, the feature running live on the other.',
  'blocks/feature-carousel':
    'Feature carousel that scrolls with snap points, arrows and the keyboard.',
  'blocks/playground': 'Change a setting, watch the result, copy the CSS that produces it.',
  'blocks/services':
    'Services as numbered rows that open as you point at them, instead of four equal cards.',
  'blocks/testimonials':
    'Two rows of testimonials sliding in opposite directions, pausing under the pointer.',
  'blocks/pricing':
    'Pricing: three plans with an annual switch, animated prices and a highlighted featured tier.',
  'blocks/contact': 'Contact section: a real form beside the other ways of reaching you.',
  'blocks/contact-map':
    'Contact details and a form side by side over a dotted map of where you work.',
  'blocks/cta': 'Closing call to action with a rotating gradient border.',
  'blocks/login': 'Login screen: a marketing panel beside the credential form.',
  'blocks/footer': 'Footer with four link columns, a newsletter field and a live status line.',
  'blocks/dashboard':
    'Branded dashboard shell with figures that count up and a chart that draws itself.',
  'blocks/navbar-docs':
    'Documentation header: brand, version, search and section tabs over a breadcrumb trail, with reading progress.',
  'blocks/hero-waitlist':
    'Waitlist hero whose one job is an email address: validated on submit, confirmed out loud.',
  'blocks/dot-ripple':
    'Decorative dotted surface with rings of light travelling out from the middle.',
  'blocks/glow-grid':
    'Six feature cards whose borders catch one light that follows the pointer across all of them.',
  'blocks/service-steps':
    'How an engagement runs, as numbered steps joined by a line — a column on phones, a row on desktop.',
  'blocks/logo-cloud': 'Customer logos that settle into place as the section arrives.',
  'blocks/stats-band': 'Figures that count up once, the first time they are scrolled into view.',
  'blocks/pricing-compare':
    'Plan comparison: every plan against every feature in a real table, with one plan highlighted.',
  'blocks/contact-faq':
    'FAQ: searchable questions in an accessible accordion, with a person to ask when the answer is missing.',
  'blocks/cta-newsletter':
    'Closing newsletter sign-up band with a visible label, a hint and an error wired by the form field.',
  'blocks/footer-columns':
    'Footer with brand, four columns of links and the legal row — an accordion on phones, columns on desktop.',
  'blocks/signup':
    'Sign-up form: name, email, a password with a strength meter and the terms, with errors that say what to fix.',
  'blocks/orders':
    'Admin orders screen: search, a status filter, the table and a running total that always agree.',
  'layouts/admin-dashboard':
    'Application shell: collapsible sidebar, top bar, and a content area with stats and a table.',
  'layouts/top-nav':
    'Application shell with horizontal navigation instead of a sidebar, for apps with few sections.',
  'layouts/analytics': 'Metrics page: filter bar, KPI row, and panels sized by importance.',
  'layouts/sidebar': 'The Sidebar component in a page: collapse behaviour and width control.',
  'layouts/settings':
    'Settings page: section navigation beside a form column, the shape every settings page has.',
  'layouts/profile': 'Profile page: an identity header over tabbed detail panels.',
  'layouts/kanban':
    'Kanban board: columns that scroll horizontally with cards that scroll inside them.',
  'layouts/chat':
    'Chat screen: a conversation list, a message thread, and a composer pinned to the bottom.',
  'layouts/login': 'A centred credential form with the fields wired to form-field.',
  'layouts/sign-up': 'Registration with validation slots and the terms checkbox that gates submit.',
};

/** The purpose of any catalog id, or null when nothing is written for it. */
export function compositionPurpose(id: string): string | null {
  const [kind, slug] = id.split('/');
  if (kind === 'recipes') return PATTERN_GUIDES[slug]?.purpose ?? null;
  return COMPOSITION_PURPOSES[id] ?? null;
}

export interface StarterGuide extends PatternGuide {
  readonly name: string;
  /** What the starter deliberately leaves to the application. */
  readonly integration: readonly string[];
}

/** The application starters (`volt starter add <slug>`), keyed by slug. */
export const STARTER_GUIDES: Readonly<Record<string, StarterGuide>> = {
  admin: {
    name: 'Admin application',
    purpose:
      'An admin application shell — responsive sidebar, header with theme and account menus — with an overview (loading, empty and error states, an invite dialog), an invoices table and a settings form.',
    useWhen:
      'Starting the signed-in part of an application: a dashboard, records to browse, and settings.',
    consumerState: [
      'the routes the shell is mounted under, and any guards on them',
      'AdminDataSource (admin-starter.data.ts): replace the fake loadOverview with your service',
      'the data-table fetch and settings-form save functions',
      'the signed-in account and what "Sign out" does',
    ],
    connect:
      'Mount ADMIN_STARTER_ROUTES under a path in app.routes.ts, register provideAdminStarterTheme() in app.config.ts, then replace AdminDataSource and pass [fetch] / [save] to the pattern components.',
    loadingAndErrors:
      'The overview renders skeletons while loading, an empty state when there is no activity, and an alert with Retry on failure; the invoices table and settings form keep their pattern states.',
    integration: [
      'routes: add ADMIN_STARTER_ROUTES as children of a path in app.routes.ts (not changed for you)',
      'theme: provideAdminStarterTheme() in app.config.ts and the Volt theme stylesheets in your global styles',
      'authentication, authorisation and real data stay in your application',
    ],
  },
  website: {
    name: 'Product website',
    purpose:
      'A one-page product website — navigation, hero, customer logos, features, pricing, FAQ, closing sign-up and footer — from existing marketing blocks under one brand.',
    useWhen: 'A landing page or small marketing site for a product.',
    consumerState: [
      'the copy, links and brand in each block',
      'what the sign-up and pricing buttons do',
    ],
    connect:
      'Add WEBSITE_STARTER_ROUTES to app.routes.ts, register provideWebsiteStarterTheme() in app.config.ts, and connect the newsletter and pricing actions to your services.',
    loadingAndErrors:
      'No asynchronous work; the newsletter form validates on submit and shows its own confirmation.',
    integration: [
      'routes: spread WEBSITE_STARTER_ROUTES into app.routes.ts (not changed for you)',
      'theme: provideWebsiteStarterTheme() in app.config.ts and the preset stylesheet in your global styles',
      'no CMS, payments or analytics are included',
    ],
  },
};
