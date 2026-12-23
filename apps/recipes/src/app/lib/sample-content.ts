/**
 * Compositions whose preview states things that are not true of anything: figures, quotes, ratings,
 * customers, certifications or prices. The gallery labels each one, and its source opens with a
 * `Sample content:` comment so whoever copies it knows what to replace (sample-content.spec.ts).
 */
export const SAMPLE_CONTENT: ReadonlySet<string> = new Set([
  'blocks/hero',
  'blocks/bento',
  'blocks/glow-grid',
  'blocks/hero-split',
  'blocks/hero-install',
  'blocks/hero-waitlist',
  'blocks/testimonials',
  'blocks/pricing',
  'blocks/pricing-compare',
  'blocks/stats-band',
  'blocks/logo-cloud',
  'blocks/services',
  'blocks/cta-newsletter',
  'blocks/footer-columns',
  'blocks/login',
  'blocks/dashboard',
  'blocks/orders',
  'layouts/admin-dashboard',
  'layouts/analytics',
  'layouts/profile',
  'layouts/sidebar',
  'layouts/top-nav',
  'recipes/data-table',
  'starters/admin',
  'starters/website',
]);
