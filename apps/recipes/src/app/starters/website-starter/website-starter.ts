import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ContactFaq, type Question } from '../../blocks/contact-faq/contact-faq';
import { CtaNewsletter } from '../../blocks/cta-newsletter/cta-newsletter';
import { FeatureShowcase } from '../../blocks/feature-showcase/feature-showcase';
import { FooterColumns } from '../../blocks/footer-columns/footer-columns';
import { HeroSpotlight } from '../../blocks/hero-spotlight/hero-spotlight';
import { LogoCloud } from '../../blocks/logo-cloud/logo-cloud';
import { NavbarMarketing, type NavbarLink } from '../../blocks/navbar-marketing/navbar-marketing';
import { PricingTiers, type Tier } from '../../blocks/pricing-tiers/pricing-tiers';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

export const WEBSITE_LINKS: readonly NavbarLink[] = [
  { label: 'The coffee', href: '#product' },
  { label: 'Plans', href: '#pricing' },
  { label: 'Questions', href: '#faq' },
];

const WEBSITE_PLANS: readonly Tier[] = [
  {
    name: 'One bag',
    blurb: 'For a cup or two a day.',
    monthly: 15,
    annual: 13,
    cta: 'Choose one bag',
    featured: false,
    features: ['250 g every month', 'Whole bean or ground', 'Free postage'],
  },
  {
    name: 'Two bags',
    blurb: 'For a household that takes turns making it.',
    monthly: 28,
    annual: 24,
    cta: 'Choose two bags',
    featured: true,
    features: ['Two different coffees', 'Monthly or fortnightly', 'Free postage'],
  },
  {
    name: 'Office',
    blurb: 'For up to thirty people.',
    monthly: 96,
    annual: 84,
    cta: 'Plan it with us',
    featured: false,
    features: ['Three kilos a month', 'One invoice', 'A grinder on loan'],
  },
];

const WEBSITE_QUESTIONS: readonly Question[] = [
  {
    id: 'skip',
    question: 'Can I skip a month?',
    answer:
      'Yes, or pause for as long as you like. The link is in the email we send before each roast.',
  },
  {
    id: 'grind',
    question: 'Which grind should I ask for?',
    answer:
      'Tell us what you brew with and we choose it. If you own a grinder, ask for whole beans.',
  },
  {
    id: 'fresh',
    question: 'How fresh is it?',
    answer: 'We roast on Monday and post on Tuesday. It is at its best from the end of that week.',
  },
  {
    id: 'cancel',
    question: 'How do I cancel?',
    answer: 'From the same email. There is no minimum term and nobody will call you.',
  },
];

/**
 * A product website on one route: navigation, hero, customers, features, pricing, FAQ, a closing
 * sign-up and the footer — existing Recipes blocks arranged as one page under one brand.
 *
 * Each section keeps its own `id`, so the navigation's in-page links and the browser's back button
 * work without a router. The copy is placeholder text: edit it in each block, or pass the inputs
 * the blocks expose (`brand`, `links`, the plans and the questions). Sign-up, pricing checkout and the
 * contact person are yours to connect; nothing here sends data anywhere.
 */
@Component({
  selector: 'app-website-starter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NavbarMarketing,
    HeroSpotlight,
    LogoCloud,
    FeatureShowcase,
    PricingTiers,
    ContactFaq,
    CtaNewsletter,
    FooterColumns,
  ],
  host: { class: 'block bg-background text-foreground' },
  template: `
    <app-navbar-marketing
      [brand]="brand()"
      [links]="links()"
      [cta]="{ label: 'Choose a plan', href: '#pricing' }"
      currentHref=""
      sticky
    />
    <main id="main">
      <app-hero-spotlight />
      <app-logo-cloud />
      <div id="product" class="scroll-mt-16">
        <app-feature-showcase />
      </div>
      <div id="pricing" class="scroll-mt-16">
        <app-pricing-tiers
          heading="One bag, two bags, or one for the office"
          description="Every plan can be skipped or paused from the email we send before each roast."
          [tiers]="plans"
        />
      </div>
      <div id="faq" class="scroll-mt-16">
        <app-contact-faq
          heading="Before your first bag"
          description="What new subscribers ask us most."
          [questions]="questions"
        />
      </div>
      <div id="start" class="scroll-mt-16">
        <app-cta-newsletter />
      </div>
    </main>
    <app-footer-columns />
  `,
})
export class WebsiteStarter {
  readonly brand = input('Harbor Roasters');
  readonly links = input<readonly NavbarLink[]>(WEBSITE_LINKS);

  protected readonly plans = WEBSITE_PLANS;
  protected readonly questions = WEBSITE_QUESTIONS;
}
