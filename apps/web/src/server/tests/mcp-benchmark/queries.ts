/**
 * The MCP discovery benchmark (plan 16): realistic developer queries and what should answer them.
 *
 * Rules, so the numbers keep meaning something:
 *  - `expect` are correct first answers, `accept` are reasonable ones (they count for top-3 and MRR
 *    only). `expect: []` is a responsibility Volt does not have: the right answer is none, or only
 *    low-confidence ones.
 *  - `holdout` queries are not used to tune the ranker. Do not add vocabulary to fix one: move it to
 *    `dev` first and write a new holdout query.
 *  - Components and compositions are scored apart.
 */
export interface BenchmarkQuery {
  readonly query: string;
  readonly expect: readonly string[];
  readonly accept?: readonly string[];
  readonly split: 'dev' | 'holdout';
}

const dev = (query: string, expect: string[], accept?: string[]): BenchmarkQuery => ({
  query,
  expect,
  accept,
  split: 'dev',
});
const holdout = (query: string, expect: string[], accept?: string[]): BenchmarkQuery => ({
  query,
  expect,
  accept,
  split: 'holdout',
});

export const COMPONENT_QUERIES: readonly BenchmarkQuery[] = [
  // Selection and search
  dev('searchable select in a form', ['combobox'], ['select', 'form-field']),
  dev('search remote users and choose one', ['combobox'], ['search']),
  dev('autocomplete a country name while typing', ['combobox']),
  dev('choose from a short native dropdown', ['select'], ['radio']),
  dev('choose several predefined tags', ['select', 'combobox'], ['listbox', 'toggle-group']),
  dev('pick several items from a long list by typing to narrow it', ['combobox'], ['select']),
  dev('pick exactly one of three plans, all visible', ['radio'], ['toggle-group', 'select']),
  dev('a list of options that stays on screen', ['listbox'], ['radio']),
  dev('filter a table with a search box', ['search'], ['input', 'table']),
  holdout('type to find a customer from the server', ['combobox'], ['search']),
  holdout('dropdown with a filter field for hundreds of currencies', ['combobox'], ['select']),
  holdout('select a role from a list in my settings form', ['select'], ['radio', 'form-field']),
  // Forms
  dev('accept terms before submitting', ['checkbox']),
  dev('immediately enable notifications', ['switch']),
  dev('select all rows checkbox with a mixed state', ['checkbox'], ['table']),
  dev('label, hint and error message for a text field', ['form-field'], ['input']),
  dev('write a long comment', ['textarea'], ['input']),
  dev('type an email address', ['input'], ['form-field']),
  dev('enter a six digit verification code', ['input-otp']),
  dev('attach a file by dragging it', ['file-upload']),
  dev('pick a check-in and check-out date', ['date-picker']),
  dev('choose a volume level approximately', ['slider']),
  dev('filter products between a minimum and maximum price', ['range-slider'], ['slider']),
  dev('react when the browser autofills a password', ['autofill'], ['input']),
  holdout('turn dark mode on and off in settings', ['switch'], ['theme', 'toggle']),
  holdout('I agree to the privacy policy box', ['checkbox']),
  holdout('multi line description field', ['textarea']),
  holdout('one time passcode boxes for two factor login', ['input-otp']),
  holdout('show validation errors under a form control', ['form-field'], ['alert', 'input']),
  // Controls
  dev('toggle bold formatting', ['toggle'], ['toggle-group', 'toolbar']),
  dev('choose text alignment', ['toggle-group'], ['radio', 'toolbar']),
  dev('switch between grid and list view', ['toggle-group'], ['tabs', 'toggle']),
  dev('group editor actions into one keyboard tab stop', ['toolbar'], ['toggle-group']),
  dev('submit button for a form', ['button']),
  holdout('italic and underline buttons in an editor', ['toggle-group', 'toggle'], ['toolbar']),
  // Navigation
  dev(
    'navigate between pages using URLs',
    ['navigation-menu'],
    ['breadcrumbs', 'button', 'sidebar', 'pagination']
  ),
  dev('site header navigation with submenu panels', ['navigation-menu'], ['dropdown-menu']),
  dev('show where the current page is in a deep hierarchy', ['breadcrumbs']),
  dev('switch between sibling panels on the same page', ['tabs'], ['accordion']),
  dev('page through a long list of results', ['pagination']),
  dev('app navigation with many destinations on the left', ['sidebar'], ['navigation-menu']),
  holdout('account menu with logout and profile actions', ['dropdown-menu'], ['popover']),
  holdout('next and previous page controls', ['pagination']),
  // Overlays
  dev('confirm permanent deletion', ['dialog']),
  dev('show a temporary save confirmation', ['toast'], ['alert']),
  dev('explain an icon button on hover', ['tooltip'], ['popover']),
  dev('small floating form next to the button that opens it', ['popover'], ['dialog']),
  dev('slide-in filters panel on mobile', ['drawer'], ['dialog', 'sidebar']),
  dev('row actions menu with edit and delete', ['dropdown-menu'], ['popover']),
  holdout('are you sure you want to delete this project', ['dialog']),
  holdout('notify the user that the link was copied', ['toast']),
  holdout('side sheet with order details without leaving the page', ['drawer'], ['dialog']),
  // Feedback, loading and display
  dev('persistent inline validation message', ['alert', 'form-field']),
  dev('warning callout at the top of a form', ['alert']),
  dev('display a loading placeholder with known shape', ['skeleton'], ['spinner']),
  dev('spinner while a request is pending', ['spinner'], ['progress', 'skeleton']),
  dev('upload progress bar', ['progress'], ['file-upload']),
  dev('show disk usage within its capacity', ['meter'], ['progress']),
  dev('no results found placeholder with an action', ['empty-state']),
  dev('FAQ sections that expand and collapse', ['accordion']),
  dev('status label such as New or Beta', ['badge']),
  dev('compare records in rows and columns', ['table']),
  dev('user picture with initials fallback', ['avatar']),
  dev('split view with draggable panels', ['resizable']),
  dev('change the colour preset at runtime', ['theme']),
  holdout('skeleton rows while the table loads', ['skeleton'], ['table', 'spinner']),
  holdout('nothing here yet screen for a new account', ['empty-state']),
  holdout('divider between menu groups', ['separator'], ['dropdown-menu']),
  holdout('container to group a project summary', ['card']),
  // Accessibility wording
  dev('accessible modal that traps focus', ['dialog'], ['drawer']),
  holdout('keyboard accessible tabbed interface', ['tabs'], ['toolbar']),
  // Exact names
  dev('combobox', ['combobox']),
  dev('Date Picker', ['date-picker']),
  dev('toggle group', ['toggle-group']),
  dev('input otp', ['input-otp']),
  holdout('dropdown menu', ['dropdown-menu']),
  // Responsibilities Volt does not have
  dev('line chart of monthly revenue', []),
  dev('rich text editor with markdown', []),
  dev('color picker', []),
  dev('interactive map with markers', []),
  dev('video player with captions', []),
  dev('tree view of folders', []),
  dev('five star rating input', []),
  holdout('bar graph for analytics', []),
  holdout('wysiwyg content editor', []),
  holdout('infinite virtual scrolling of a million rows', []),
  holdout('send an email from the browser', []),
  holdout('process a credit card payment', []),
];

export const COMPOSITION_QUERIES: readonly BenchmarkQuery[] = [
  dev(
    'responsive admin application shell',
    ['starters/admin', 'layouts/admin-dashboard'],
    ['layouts/sidebar']
  ),
  dev('filter and paginate application data', ['recipes/data-table'], ['blocks/orders']),
  dev('settings form that saves a profile', ['recipes/settings-form'], ['layouts/settings']),
  dev('server side user search', ['recipes/async-search']),
  dev('pricing plans section', ['blocks/pricing'], ['blocks/pricing-compare']),
  dev('compare plan features side by side', ['blocks/pricing-compare'], ['blocks/pricing']),
  dev('login page', ['layouts/login', 'blocks/login']),
  dev('create account screen', ['layouts/sign-up', 'blocks/signup']),
  dev('marketing website starter', ['starters/website']),
  dev('customer testimonials section', ['blocks/testimonials']),
  dev('contact form with frequently asked questions', ['blocks/contact-faq'], ['blocks/contact']),
  dev(
    'newsletter signup call to action',
    ['blocks/cta-newsletter'],
    ['blocks/cta', 'blocks/hero-waitlist']
  ),
  dev('kanban board layout', ['layouts/kanban']),
  dev('chat conversation screen', ['layouts/chat']),
  dev('section navigation that highlights while scrolling', ['recipes/section-nav']),
  holdout(
    'dashboard with analytics cards',
    ['layouts/analytics', 'layouts/admin-dashboard'],
    ['blocks/dashboard', 'starters/admin']
  ),
  holdout('footer with several columns of links', ['blocks/footer-columns'], ['blocks/footer']),
  holdout('table of invoices with sorting', ['recipes/data-table'], ['blocks/orders']),
  holdout('landing page hero with a waitlist', ['blocks/hero-waitlist']),
  holdout('strip of customer logos', ['blocks/logo-cloud']),
  holdout('user profile page', ['layouts/profile'], ['layouts/settings']),
  holdout('a whole internal back office app to start from', ['starters/admin']),
  dev('shopping cart checkout with payment processing', []),
  holdout('realtime multiplayer video call', []),
];

/**
 * Round 1 of unseen phrasings. First scored with the vocabulary frozen (old ranker top-1 18.8%, new
 * 25.0%): proof that the original queries had been fitted. They are `dev` now.
 */
const second = (query: string, expect: string[], accept?: string[]): BenchmarkQuery => ({
  query,
  expect,
  accept,
  split: 'dev',
});

export const ROUND_TWO_QUERIES: readonly BenchmarkQuery[] = [
  second('let people look up a city and select it', ['combobox'], ['select']),
  second('a yes or no question that must be ticked to continue', ['checkbox']),
  second('flip airplane mode', ['switch']),
  second('popup asking before we wipe the database', ['dialog']),
  second('little message that disappears after saving', ['toast']),
  second('grey boxes while cards are fetching', ['skeleton'], ['spinner']),
  second('three-dot menu on each table row', ['dropdown-menu']),
  second('explain what a gear button does when you point at it', ['tooltip']),
  second('step through search results twenty at a time', ['pagination']),
  second('collapsible help topics', ['accordion']),
  second('left rail with links to every area of the product', ['sidebar'], ['navigation-menu']),
  second('birthday field', ['date-picker'], ['input']),
  second('let someone paste the code we texted them', ['input-otp']),
  second('profile picture with a fallback', ['avatar']),
  second('small pill saying how many unread', ['badge']),
  second('how full the storage is', ['meter'], ['progress']),
  second('gantt chart', []),
  second('signature drawing pad', []),
  second('barcode scanner', []),
  second('countdown timer', []),
];

/**
 * Round 2: written after the vocabulary above was frozen, scored once, nothing changed for them.
 * This is the figure to expect from a request nobody anticipated. Same author as the vocabulary, so
 * it is still not an independent evaluation.
 */
const late = (query: string, expect: string[], accept?: string[]): BenchmarkQuery => ({
  query,
  expect,
  accept,
  split: 'holdout',
});

export const LATE_COMPONENT_QUERIES: readonly BenchmarkQuery[] = [
  late('let shoppers find their university among thousands', ['combobox'], ['select', 'search']),
  late('require the visitor to accept cookies by marking a square', ['checkbox']),
  late('a control to mute the app right away', ['switch'], ['toggle']),
  late('block the screen until they choose to discard or keep changes', ['dialog']),
  late('quick heads up that the upload finished', ['toast'], ['alert']),
  late('what to render before the article text arrives', ['skeleton'], ['spinner']),
  late('menu of things you can do with an invoice', ['dropdown-menu']),
  late('clarify an abbreviation when focused', ['tooltip'], ['popover']),
  late('organise account, billing and security in one view', ['tabs'], ['accordion', 'sidebar']),
  late('pick one shipping method', ['radio'], ['select']),
  late('password input', ['input'], ['form-field']),
  late('how much of the course is done', ['progress'], ['meter']),
  late('trail back to the parent folder', ['breadcrumbs']),
  late('tell the visitor their trial has expired, always visible', ['alert']),
  late('adjust brightness', ['slider']),
  late('rows of orders with columns', ['table']),
  late('customer feedback message box', ['textarea'], ['form-field']),
  late('import a CSV from the computer', ['file-upload']),
  late('org chart', []),
  late('scan a QR code', []),
  late('drawing canvas', []),
  late('text to speech', []),
];

/**
 * Plan 19 blind set (frozen 2026-12-09). Written from the catalogue's component and composition
 * names only, without reading `intent-vocabulary.ts` or the earlier sets, and scored once.
 * REPORTED, NEVER ASSERTED, NEVER TUNED AGAINST: adding vocabulary to fix one of these turns it
 * into a development query and the set stops measuring anything. Same author as the vocabulary
 * and the ranker, so it is still not an independent evaluation.
 */
const blind = (query: string, expect: string[], accept?: string[]): BenchmarkQuery => ({
  query,
  expect,
  accept,
  split: 'holdout',
});

export const PLAN_19_BLIND_COMPONENT_QUERIES: readonly BenchmarkQuery[] = [
  blind('let the user choose a date from a calendar popup', ['date-picker'], ['input']),
  blind('show something is loading while the form submits', ['spinner'], ['progress', 'skeleton']),
  blind('what to show when a search finds nothing', ['empty-state']),
  blind('panel that slides in from the edge to edit a record', ['drawer'], ['dialog']),
  blind('floating box with extra details next to a button', ['popover'], ['tooltip']),
  blind('a strip of bold and italic buttons above a text area', ['toolbar'], ['toggle-group']),
  blind('drag the divider between two side by side panes', ['resizable']),
  blind('choose a minimum and maximum price', ['range-slider'], ['slider']),
  blind('a banner telling the user their payment failed', ['alert'], ['toast']),
  blind('drop several images to upload them', ['file-upload']),
  blind('round photo of a person that shows initials when missing', ['avatar']),
  blind('thin line between two sections of a page', ['separator']),
  blind('box that groups a title with some content', ['card']),
  blind('six boxes for the digits of a verification code', ['input-otp']),
  blind('show where you are in the site hierarchy', ['breadcrumbs']),
  blind('a sliding control to turn a setting on or off', ['switch'], ['toggle']),
  blind('choose between list view and grid view', ['toggle-group'], ['tabs', 'radio']),
  blind('a multi-line field for a longer comment', ['textarea']),
  blind('previous and next links for pages of results', ['pagination']),
  blind('how many of the five onboarding steps are done', ['progress'], ['meter']),
  blind('rich text editor', []),
  blind('spreadsheet with formulas', []),
  blind('map with markers', []),
  blind('colour picker', []),
];

export const PLAN_19_BLIND_COMPOSITION_QUERIES: readonly BenchmarkQuery[] = [
  blind('a page where visitors enter email and password to get into their account', [
    'layouts/login',
    'blocks/login',
  ]),
  blind('register new people with a name, email and password', [
    'layouts/sign-up',
    'blocks/signup',
  ]),
  blind('cards on a board that you move between columns', ['layouts/kanban']),
  blind('what customers say about us, with quotes', ['blocks/testimonials']),
  blind('tiers and what each costs per month', ['blocks/pricing'], ['blocks/pricing-compare']),
  blind('sticky list of links to the headings of a long page', ['recipes/section-nav']),
  blind('live results from the server as someone types', ['recipes/async-search']),
  blind('video call grid', []),
  blind('shopping cart checkout', []),
];

/**
 * Plan 21 (VOLT-AUD-009). Two sets, kept apart:
 *
 *  - `PLAN_21_AUDIT_QUERIES`: the eight hosted queries of the 2026-12-11 independent audit (§6E),
 *    verbatim. Known before any change, so they are development queries: the two misses (a split
 *    pane answered with Separator, settings panes answered with Switch) are what the change targets.
 *  - `PLAN_21_HELDOUT_QUERIES`: written and frozen 2026-12-11 BEFORE the ranker or the vocabulary
 *    was touched, and scored once before and once after. The class the audit found: an everyday
 *    word that is also a component name ("switch", "line", "panel", "toggle", "slide") next to the
 *    words that say what is meant. No query names its expected component, except the exact-name
 *    rows at the end, which check that naming a component still wins. Neutral rows ("panel") have
 *    several acceptable answers. REPORTED, NEVER TUNED AGAINST; same author as the ranker, so not an
 *    independent evaluation.
 */
export const PLAN_21_AUDIT_QUERIES: readonly BenchmarkQuery[] = [
  dev('Confirm workspace removal in a modal', ['dialog'], ['alert-dialog']),
  dev('Choose someone from asynchronous server results', ['combobox']),
  dev('Enter a six-digit verification code in cells', ['input-otp']),
  dev('Temporary save notification with Undo', ['toast']),
  dev('Draggable, keyboard-adjustable split pane', ['resizable']),
  dev('Choose check-in and check-out dates', ['date-picker']),
  dev('Switch between settings panes with arrow keys', ['tabs']),
  dev('Semantic invoice rows and headers', ['table']),
];

const frozen = (query: string, expect: string[], accept?: string[]): BenchmarkQuery => ({
  query,
  expect,
  accept,
  split: 'holdout',
});

export const PLAN_21_HELDOUT_QUERIES: readonly BenchmarkQuery[] = [
  // Peer views: "switch", "panel", "pane" are not Switch or a resizable pane here.
  frozen('move between peer views of a profile with arrow keys', ['tabs'], ['toolbar']),
  frozen('switch from the overview pane to the activity pane', ['tabs']),
  frozen('flip between related panels without leaving the page', ['tabs'], ['accordion']),
  frozen(
    'switch between monthly and yearly pricing',
    ['toggle-group', 'tabs'],
    ['switch', 'radio']
  ),
  // Adjustable regions: "line", "edge", "divide" are not a Separator here.
  frozen('a handle the user drags to give the editor more room than the preview', ['resizable']),
  frozen('adjust the width of a side pane by dragging its edge', ['resizable'], ['sidebar']),
  frozen('keyboard adjustable boundary between two regions', ['resizable'], ['separator']),
  frozen('divide the screen into a code panel and a result panel the user can resize', [
    'resizable',
  ]),
  // The homonym used in its own sense.
  frozen('visual rule separating two groups of links', ['separator']),
  frozen('a plain horizontal line between paragraphs', ['separator']),
  frozen('switch a feature flag on immediately', ['switch'], ['toggle']),
  frozen('on and off control for email alerts', ['switch'], ['checkbox', 'toggle']),
  frozen('bold and italic buttons that stay pressed', ['toggle-group', 'toggle'], ['toolbar']),
  frozen('slide to pick a brightness level', ['slider']),
  // Neutral: several answers are right.
  frozen('panel', ['card', 'sheet', 'drawer', 'resizable', 'tabs', 'accordion', 'collapsible']),
  frozen('switch views', ['tabs', 'toggle-group'], ['switch']),
  // Naming a component still answers with it.
  frozen('separator', ['separator']),
  frozen('switch', ['switch']),
  frozen('tabs', ['tabs']),
  frozen('resizable panels', ['resizable']),
  frozen('toggle group', ['toggle-group']),
];
