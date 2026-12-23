import type { PlainTranslationKey } from '@shared/i18n/i18n';
import type { PreviewFrame } from './preview-frame';

/**
 * The blocks catalog.
 *
 * A block is a whole page section — a hero, a pricing table, a footer — composed from
 * Volt components and copied into a project wholesale. It is deliberately not a library
 * export: the moment a section ships as a dependency, every product using it looks the
 * same and nobody can change the parts they need to change. `packages/volt/` stays the
 * component surface; this stays the arrangement of it.
 *
 * The catalog is grouped by the kind of section rather than by one flat "marketing"
 * heading, because that is how the need arrives — nobody goes looking for "a nice block",
 * they go looking for a hero. It also makes the gaps legible: an empty category is a
 * visible promise, which is why `UPCOMING_BLOCKS` sits next to this rather than in a
 * roadmap nobody opens.
 */
export interface BlockCategory {
  readonly id: string;
  readonly labelKey: PlainTranslationKey;
  /** Shown once above the category, so the cards underneath do not each re-explain it. */
  readonly blurbKey: PlainTranslationKey;
}

export interface BlockMetadata {
  /** Route segment under `/blocks/`. */
  readonly slug: string;
  readonly path: string;
  readonly labelKey: PlainTranslationKey;
  readonly category: BlockCategory['id'];
  /** One line for the gallery card. */
  readonly taglineKey: PlainTranslationKey;
  /** What actually moves, in the visitor's terms. Shown on the block's own page. */
  readonly motionKey: PlainTranslationKey;
  /** Volt components the block is built from, linked back to their own docs. */
  readonly atoms: readonly BlockAtom[];
  /** How its card frames it; `DEFAULT_FRAME` when left out. */
  readonly frame?: PreviewFrame;
}

export interface BlockAtom {
  readonly name: string;
  readonly path: string;
}

export interface BlockGroup {
  readonly headingKey: PlainTranslationKey;
  readonly blocks: readonly BlockMetadata[];
}

/**
 * The order of the listing: the sections people come looking for first, then the application ones,
 * and last the thin bars (navigation, footers) that say little as a first impression.
 */
export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  {
    id: 'hero',
    labelKey: 'blocks.categories.hero.label',
    blurbKey: 'blocks.categories.hero.blurb',
  },
  {
    id: 'features',
    labelKey: 'blocks.categories.features.label',
    blurbKey: 'blocks.categories.features.blurb',
  },
  {
    id: 'backgrounds',
    labelKey: 'blocks.categories.backgrounds.label',
    blurbKey: 'blocks.categories.backgrounds.blurb',
  },
  {
    id: 'services',
    labelKey: 'blocks.categories.services.label',
    blurbKey: 'blocks.categories.services.blurb',
  },
  {
    id: 'proof',
    labelKey: 'blocks.categories.proof.label',
    blurbKey: 'blocks.categories.proof.blurb',
  },
  {
    id: 'pricing',
    labelKey: 'blocks.categories.pricing.label',
    blurbKey: 'blocks.categories.pricing.blurb',
  },
  {
    id: 'cta',
    labelKey: 'blocks.categories.cta.label',
    blurbKey: 'blocks.categories.cta.blurb',
  },
  {
    id: 'contact',
    labelKey: 'blocks.categories.contact.label',
    blurbKey: 'blocks.categories.contact.blurb',
  },
  {
    id: 'app',
    labelKey: 'blocks.categories.app.label',
    blurbKey: 'blocks.categories.app.blurb',
  },
  {
    id: 'auth',
    labelKey: 'blocks.categories.auth.label',
    blurbKey: 'blocks.categories.auth.blurb',
  },
  {
    id: 'navigation',
    labelKey: 'blocks.categories.navigation.label',
    blurbKey: 'blocks.categories.navigation.blurb',
  },
  {
    id: 'footer',
    labelKey: 'blocks.categories.footer.label',
    blurbKey: 'blocks.categories.footer.blurb',
  },
];

const CATALOG_BLOCKS = [
  {
    slug: 'hero',
    path: '/blocks/hero',
    labelKey: 'blocks.items.hero.label',
    category: 'hero',
    taglineKey: 'blocks.items.hero.tagline',
    motionKey: 'blocks.items.hero.motion',
    frame: { fit: 'crop', width: 1040 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltAvatar', path: '/docs/components/avatar' },
    ],
  },
  {
    slug: 'hero-split',
    path: '/blocks/hero-split',
    labelKey: 'blocks.items.heroSplit.label',
    category: 'hero',
    taglineKey: 'blocks.items.heroSplit.tagline',
    motionKey: 'blocks.items.heroSplit.motion',
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltProgress', path: '/docs/components/progress' },
    ],
  },
  {
    slug: 'hero-rail',
    path: '/blocks/hero-rail',
    labelKey: 'blocks.items.heroRail.label',
    category: 'hero',
    taglineKey: 'blocks.items.heroRail.tagline',
    motionKey: 'blocks.items.heroRail.motion',
    atoms: [
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
      { name: 'VoltTooltip', path: '/docs/components/tooltip' },
    ],
  },
  {
    slug: 'hero-product',
    path: '/blocks/hero-product',
    labelKey: 'blocks.items.heroProduct.label',
    category: 'hero',
    taglineKey: 'blocks.items.heroProduct.tagline',
    motionKey: 'blocks.items.heroProduct.motion',
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltProgress', path: '/docs/components/progress' },
      { name: 'VoltSwitch', path: '/docs/components/switch' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
    ],
  },
  {
    slug: 'hero-install',
    path: '/blocks/hero-install',
    labelKey: 'blocks.items.heroInstall.label',
    category: 'hero',
    taglineKey: 'blocks.items.heroInstall.tagline',
    motionKey: 'blocks.items.heroInstall.motion',
    atoms: [
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
    ],
  },
  {
    slug: 'hero-glyphs',
    path: '/blocks/hero-glyphs',
    labelKey: 'blocks.items.heroGlyphs.label',
    category: 'hero',
    taglineKey: 'blocks.items.heroGlyphs.tagline',
    motionKey: 'blocks.items.heroGlyphs.motion',
    atoms: [{ name: 'VoltButton', path: '/docs/components/button' }],
  },
  {
    slug: 'hero-waitlist',
    path: '/blocks/hero-waitlist',
    labelKey: 'blocks.items.heroWaitlist.label',
    category: 'hero',
    taglineKey: 'blocks.items.heroWaitlist.tagline',
    motionKey: 'blocks.items.heroWaitlist.motion',
    frame: { fit: 'crop', width: 1024 },
    atoms: [
      { name: 'VoltFormField', path: '/docs/components/form-field' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltAvatar', path: '/docs/components/avatar' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'bento',
    path: '/blocks/bento',
    labelKey: 'blocks.items.bento.label',
    category: 'features',
    taglineKey: 'blocks.items.bento.tagline',
    motionKey: 'blocks.items.bento.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'feature-showcase',
    path: '/blocks/feature-showcase',
    labelKey: 'blocks.items.featureShowcase.label',
    category: 'features',
    taglineKey: 'blocks.items.featureShowcase.tagline',
    motionKey: 'blocks.items.featureShowcase.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltMeter', path: '/docs/components/meter' },
    ],
  },
  {
    slug: 'scroll-story',
    path: '/blocks/scroll-story',
    labelKey: 'blocks.items.scrollStory.label',
    category: 'features',
    taglineKey: 'blocks.items.scrollStory.tagline',
    motionKey: 'blocks.items.scrollStory.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'service-panels',
    path: '/blocks/service-panels',
    labelKey: 'blocks.items.servicePanels.label',
    category: 'features',
    taglineKey: 'blocks.items.servicePanels.tagline',
    motionKey: 'blocks.items.servicePanels.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'swap-story',
    path: '/blocks/swap-story',
    labelKey: 'blocks.items.swapStory.label',
    category: 'features',
    taglineKey: 'blocks.items.swapStory.tagline',
    motionKey: 'blocks.items.swapStory.motion',
    atoms: [{ name: 'VoltBadge', path: '/docs/components/badge' }],
  },
  {
    slug: 'gallery-tabs',
    path: '/blocks/gallery-tabs',
    labelKey: 'blocks.items.galleryTabs.label',
    category: 'features',
    taglineKey: 'blocks.items.galleryTabs.tagline',
    motionKey: 'blocks.items.galleryTabs.motion',
    atoms: [
      { name: 'VoltTabs', path: '/docs/components/tabs' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
      { name: 'VoltDialog', path: '/docs/components/dialog' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltTooltip', path: '/docs/components/tooltip' },
    ],
  },
  {
    slug: 'source-preview',
    path: '/blocks/source-preview',
    labelKey: 'blocks.items.sourcePreview.label',
    category: 'features',
    taglineKey: 'blocks.items.sourcePreview.tagline',
    motionKey: 'blocks.items.sourcePreview.motion',
    frame: { fit: 'center', width: 1080 },
    atoms: [
      { name: 'VoltAlert', path: '/docs/components/alert' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'feature-tour',
    path: '/blocks/feature-tour',
    labelKey: 'blocks.items.featureTour.label',
    category: 'features',
    taglineKey: 'blocks.items.featureTour.tagline',
    motionKey: 'blocks.items.featureTour.motion',
    atoms: [
      { name: 'VoltTabs', path: '/docs/components/tabs' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltSwitch', path: '/docs/components/switch' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'feature-carousel',
    path: '/blocks/feature-carousel',
    labelKey: 'blocks.items.featureCarousel.label',
    category: 'features',
    taglineKey: 'blocks.items.featureCarousel.tagline',
    motionKey: 'blocks.items.featureCarousel.motion',
    frame: { fit: 'crop', width: 1040 },
    atoms: [{ name: 'VoltButton', path: '/docs/components/button' }],
  },
  {
    slug: 'playground',
    path: '/blocks/playground',
    labelKey: 'blocks.items.playground.label',
    category: 'features',
    taglineKey: 'blocks.items.playground.tagline',
    motionKey: 'blocks.items.playground.motion',
    atoms: [
      { name: 'VoltSelect', path: '/docs/components/select' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
      { name: 'VoltSlider', path: '/docs/components/slider' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'glow-grid',
    path: '/blocks/glow-grid',
    labelKey: 'blocks.items.glowGrid.label',
    category: 'features',
    taglineKey: 'blocks.items.glowGrid.tagline',
    motionKey: 'blocks.items.glowGrid.motion',
    atoms: [{ name: 'VoltCard', path: '/docs/components/card' }],
  },
  {
    slug: 'particle-wave',
    path: '/blocks/particle-wave',
    labelKey: 'blocks.items.particleWave.label',
    category: 'backgrounds',
    taglineKey: 'blocks.items.particleWave.tagline',
    motionKey: 'blocks.items.particleWave.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'light-threads',
    path: '/blocks/light-threads',
    labelKey: 'blocks.items.lightThreads.label',
    category: 'backgrounds',
    taglineKey: 'blocks.items.lightThreads.tagline',
    motionKey: 'blocks.items.lightThreads.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'glyph-field',
    path: '/blocks/glyph-field',
    labelKey: 'blocks.items.glyphField.label',
    category: 'backgrounds',
    taglineKey: 'blocks.items.glyphField.tagline',
    motionKey: 'blocks.items.glyphField.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'dot-ripple',
    path: '/blocks/dot-ripple',
    labelKey: 'blocks.items.dotRipple.label',
    category: 'backgrounds',
    taglineKey: 'blocks.items.dotRipple.tagline',
    motionKey: 'blocks.items.dotRipple.motion',
    frame: { fit: 'center', width: 1040 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'services',
    path: '/blocks/services',
    labelKey: 'blocks.items.services.label',
    category: 'services',
    taglineKey: 'blocks.items.services.tagline',
    motionKey: 'blocks.items.services.motion',
    frame: { fit: 'crop', width: 1080 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltSeparator', path: '/docs/components/separator' },
    ],
  },
  {
    slug: 'service-steps',
    path: '/blocks/service-steps',
    labelKey: 'blocks.items.serviceSteps.label',
    category: 'services',
    taglineKey: 'blocks.items.serviceSteps.tagline',
    motionKey: 'blocks.items.serviceSteps.motion',
    frame: { fit: 'center', width: 1080 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'testimonials',
    path: '/blocks/testimonials',
    labelKey: 'blocks.items.testimonials.label',
    category: 'proof',
    taglineKey: 'blocks.items.testimonials.tagline',
    motionKey: 'blocks.items.testimonials.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltAvatar', path: '/docs/components/avatar' },
    ],
  },
  {
    slug: 'logo-cloud',
    path: '/blocks/logo-cloud',
    labelKey: 'blocks.items.logoCloud.label',
    category: 'proof',
    taglineKey: 'blocks.items.logoCloud.tagline',
    motionKey: 'blocks.items.logoCloud.motion',
    frame: { fit: 'center', width: 940 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'stats-band',
    path: '/blocks/stats-band',
    labelKey: 'blocks.items.statsBand.label',
    category: 'proof',
    taglineKey: 'blocks.items.statsBand.tagline',
    motionKey: 'blocks.items.statsBand.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltSeparator', path: '/docs/components/separator' },
    ],
  },
  {
    slug: 'pricing',
    path: '/blocks/pricing',
    labelKey: 'blocks.items.pricing.label',
    category: 'pricing',
    taglineKey: 'blocks.items.pricing.tagline',
    motionKey: 'blocks.items.pricing.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltSwitch', path: '/docs/components/switch' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'pricing-compare',
    path: '/blocks/pricing-compare',
    labelKey: 'blocks.items.pricingCompare.label',
    category: 'pricing',
    taglineKey: 'blocks.items.pricingCompare.tagline',
    motionKey: 'blocks.items.pricingCompare.motion',
    atoms: [
      { name: 'VoltTable', path: '/docs/components/table' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'cta',
    path: '/blocks/cta',
    labelKey: 'blocks.items.cta.label',
    category: 'cta',
    taglineKey: 'blocks.items.cta.tagline',
    motionKey: 'blocks.items.cta.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltInput', path: '/docs/components/input' },
    ],
  },
  {
    slug: 'cta-newsletter',
    path: '/blocks/cta-newsletter',
    labelKey: 'blocks.items.ctaNewsletter.label',
    category: 'cta',
    taglineKey: 'blocks.items.ctaNewsletter.tagline',
    motionKey: 'blocks.items.ctaNewsletter.motion',
    frame: { fit: 'center', width: 900 },
    atoms: [
      { name: 'VoltFormField', path: '/docs/components/form-field' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'contact',
    path: '/blocks/contact',
    labelKey: 'blocks.items.contact.label',
    category: 'contact',
    taglineKey: 'blocks.items.contact.tagline',
    motionKey: 'blocks.items.contact.motion',
    frame: { fit: 'crop', width: 1040 },
    atoms: [
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltTextarea', path: '/docs/components/textarea' },
      { name: 'VoltSelect', path: '/docs/components/select' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'contact-map',
    path: '/blocks/contact-map',
    labelKey: 'blocks.items.contactMap.label',
    category: 'contact',
    taglineKey: 'blocks.items.contactMap.tagline',
    motionKey: 'blocks.items.contactMap.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltFormField', path: '/docs/components/form-field' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltTextarea', path: '/docs/components/textarea' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltAlert', path: '/docs/components/alert' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'contact-faq',
    path: '/blocks/contact-faq',
    labelKey: 'blocks.items.contactFaq.label',
    category: 'contact',
    taglineKey: 'blocks.items.contactFaq.tagline',
    motionKey: 'blocks.items.contactFaq.motion',
    frame: { fit: 'crop', width: 1040 },
    atoms: [
      { name: 'VoltAccordion', path: '/docs/components/accordion' },
      { name: 'VoltSearch', path: '/docs/components/search' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltEmptyState', path: '/docs/components/empty-state' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'dashboard',
    path: '/blocks/dashboard',
    labelKey: 'blocks.items.dashboard.label',
    category: 'app',
    taglineKey: 'blocks.items.dashboard.tagline',
    motionKey: 'blocks.items.dashboard.motion',
    atoms: [
      { name: 'VoltSidebar', path: '/docs/components/sidebar' },
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltAvatar', path: '/docs/components/avatar' },
    ],
  },
  {
    slug: 'orders',
    path: '/blocks/orders',
    labelKey: 'blocks.items.orders.label',
    category: 'app',
    taglineKey: 'blocks.items.orders.tagline',
    motionKey: 'blocks.items.orders.motion',
    atoms: [
      { name: 'VoltTable', path: '/docs/components/table' },
      { name: 'VoltToggleGroup', path: '/docs/components/toggle-group' },
      { name: 'VoltSearch', path: '/docs/components/search' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltEmptyState', path: '/docs/components/empty-state' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'login',
    path: '/blocks/login',
    labelKey: 'blocks.items.login.label',
    category: 'auth',
    taglineKey: 'blocks.items.login.tagline',
    motionKey: 'blocks.items.login.motion',
    frame: { fit: 'crop', width: 1120 },
    atoms: [
      { name: 'VoltFormField', path: '/docs/components/form-field' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltAvatar', path: '/docs/components/avatar' },
    ],
  },
  {
    slug: 'signup',
    path: '/blocks/signup',
    labelKey: 'blocks.items.signup.label',
    category: 'auth',
    taglineKey: 'blocks.items.signup.tagline',
    motionKey: 'blocks.items.signup.motion',
    atoms: [
      { name: 'VoltCard', path: '/docs/components/card' },
      { name: 'VoltFormField', path: '/docs/components/form-field' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltMeter', path: '/docs/components/meter' },
      { name: 'VoltCheckbox', path: '/docs/components/checkbox' },
      { name: 'VoltSeparator', path: '/docs/components/separator' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'navbar-marketing',
    path: '/blocks/navbar-marketing',
    labelKey: 'blocks.items.navbarMarketing.label',
    category: 'navigation',
    taglineKey: 'blocks.items.navbarMarketing.tagline',
    motionKey: 'blocks.items.navbarMarketing.motion',
    frame: { fit: 'center', width: 700 },
    atoms: [{ name: 'VoltButton', path: '/docs/components/button' }],
  },
  {
    slug: 'navbar-app',
    path: '/blocks/navbar-app',
    labelKey: 'blocks.items.navbarApp.label',
    category: 'navigation',
    taglineKey: 'blocks.items.navbarApp.tagline',
    motionKey: 'blocks.items.navbarApp.motion',
    frame: { fit: 'center', width: 780 },
    atoms: [
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltAvatar', path: '/docs/components/avatar' },
    ],
  },
  {
    slug: 'page-header',
    path: '/blocks/page-header',
    labelKey: 'blocks.items.pageHeader.label',
    category: 'navigation',
    taglineKey: 'blocks.items.pageHeader.tagline',
    motionKey: 'blocks.items.pageHeader.motion',
    frame: { fit: 'center', width: 700 },
    atoms: [
      { name: 'VoltBreadcrumbs', path: '/docs/components/breadcrumbs' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'header-editorial',
    path: '/blocks/header-editorial',
    labelKey: 'blocks.items.headerEditorial.label',
    category: 'navigation',
    taglineKey: 'blocks.items.headerEditorial.tagline',
    motionKey: 'blocks.items.headerEditorial.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
  {
    slug: 'navbar-docs',
    path: '/blocks/navbar-docs',
    labelKey: 'blocks.items.navbarDocs.label',
    category: 'navigation',
    taglineKey: 'blocks.items.navbarDocs.tagline',
    motionKey: 'blocks.items.navbarDocs.motion',
    frame: { fit: 'center', width: 780 },
    atoms: [
      { name: 'VoltBreadcrumbs', path: '/docs/components/breadcrumbs' },
      { name: 'VoltSelect', path: '/docs/components/select' },
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltSearch', path: '/docs/components/search' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
    ],
  },
  {
    slug: 'footer-compact',
    path: '/blocks/footer-compact',
    labelKey: 'blocks.items.footerCompact.label',
    category: 'footer',
    taglineKey: 'blocks.items.footerCompact.tagline',
    motionKey: 'blocks.items.footerCompact.motion',
    frame: { fit: 'center', width: 700 },
    atoms: [{ name: 'VoltSeparator', path: '/docs/components/separator' }],
  },
  {
    slug: 'footer-curtain',
    path: '/blocks/footer-curtain',
    labelKey: 'blocks.items.footerCurtain.label',
    category: 'footer',
    taglineKey: 'blocks.items.footerCurtain.tagline',
    motionKey: 'blocks.items.footerCurtain.motion',
    frame: { fit: 'crop-end', width: 1180 },
    atoms: [
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltSeparator', path: '/docs/components/separator' },
      { name: 'VoltTooltip', path: '/docs/components/tooltip' },
    ],
  },
  {
    slug: 'footer',
    path: '/blocks/footer',
    labelKey: 'blocks.items.footer.label',
    category: 'footer',
    taglineKey: 'blocks.items.footer.tagline',
    motionKey: 'blocks.items.footer.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltInput', path: '/docs/components/input' },
      { name: 'VoltButton', path: '/docs/components/button' },
      { name: 'VoltSeparator', path: '/docs/components/separator' },
    ],
  },
  {
    slug: 'footer-columns',
    path: '/blocks/footer-columns',
    labelKey: 'blocks.items.footerColumns.label',
    category: 'footer',
    taglineKey: 'blocks.items.footerColumns.tagline',
    motionKey: 'blocks.items.footerColumns.motion',
    frame: { fit: 'center', width: 1000 },
    atoms: [
      { name: 'VoltAccordion', path: '/docs/components/accordion' },
      { name: 'VoltSeparator', path: '/docs/components/separator' },
      { name: 'VoltBadge', path: '/docs/components/badge' },
      { name: 'VoltButton', path: '/docs/components/button' },
    ],
  },
] as const satisfies readonly BlockMetadata[];

/** A slug that exists, so a hand-picked selection of blocks cannot name one that does not. */
export type BlockSlug = (typeof CATALOG_BLOCKS)[number]['slug'];

/** Every block, in the order of `BLOCK_CATEGORIES`. */
export const BLOCKS: readonly BlockMetadata[] = CATALOG_BLOCKS;

/**
 * The catalog, grouped for navigation. Built from the categories rather than written out
 * again, so a block can never appear in the sidebar under a heading its page disagrees
 * with. Categories with nothing in them yet are dropped rather than rendered empty.
 */
export const BLOCK_GROUPS: readonly BlockGroup[] = BLOCK_CATEGORIES.map(category => ({
  headingKey: category.labelKey,
  blocks: BLOCKS.filter(block => block.category === category.id),
})).filter(group => group.blocks.length > 0);

/**
 * Announced, not built. Kept here rather than in a roadmap page so the gallery can show
 * the shape of the set — a visitor deciding whether to adopt this wants to know what is
 * missing, and finding out later is worse than being told now.
 */
export const UPCOMING_BLOCKS: readonly {
  readonly labelKey: PlainTranslationKey;
  readonly taglineKey: PlainTranslationKey;
}[] = [
  {
    labelKey: 'blocks.upcoming.team.label',
    taglineKey: 'blocks.upcoming.team.tagline',
  },
];

/**
 * Looks a block up by its route segment.
 *
 * Throws rather than returning `undefined`: the only callers are the block pages, whose
 * slugs are written next to their imports, so a miss is a typo the build should surface
 * rather than a case a template has to handle.
 */
export function blockBySlug(slug: string): BlockMetadata {
  const block = BLOCKS.find(entry => entry.slug === slug);

  if (!block) {
    throw new Error(`Unknown block: ${slug}`);
  }

  return block;
}

/** The category a block belongs to, for the heading on its own page. */
export function categoryFor(block: BlockMetadata): BlockCategory {
  const category = BLOCK_CATEGORIES.find(entry => entry.id === block.category);

  if (!category) {
    throw new Error(`Block ${block.slug} claims unknown category: ${block.category}`);
  }

  return category;
}
