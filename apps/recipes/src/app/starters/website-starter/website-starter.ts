import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ContactFaq } from '../../blocks/contact-faq/contact-faq';
import { CtaNewsletter } from '../../blocks/cta-newsletter/cta-newsletter';
import { FeatureShowcase } from '../../blocks/feature-showcase/feature-showcase';
import { FooterColumns } from '../../blocks/footer-columns/footer-columns';
import { HeroSpotlight } from '../../blocks/hero-spotlight/hero-spotlight';
import { LogoCloud } from '../../blocks/logo-cloud/logo-cloud';
import { NavbarMarketing, type NavbarLink } from '../../blocks/navbar-marketing/navbar-marketing';
import { PricingTiers } from '../../blocks/pricing-tiers/pricing-tiers';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

export const WEBSITE_LINKS: readonly NavbarLink[] = [
  { label: 'Product', href: '#product' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

/**
 * A product website on one route: navigation, hero, customers, features, pricing, FAQ, a closing
 * sign-up and the footer — existing Recipes blocks arranged as one page under one brand.
 *
 * Each section keeps its own `id`, so the navigation's in-page links and the browser's back button
 * work without a router. The copy is placeholder text: edit it in each block, or pass the inputs
 * the blocks expose (`brand`, `links`, the feature list). Sign-up, pricing checkout and the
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
      [cta]="{ label: 'Get started', href: '#start' }"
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
        <app-pricing-tiers />
      </div>
      <div id="faq" class="scroll-mt-16">
        <app-contact-faq />
      </div>
      <div id="start" class="scroll-mt-16">
        <app-cta-newsletter />
      </div>
    </main>
    <app-footer-columns />
  `,
})
export class WebsiteStarter {
  readonly brand = input('Northwind');
  readonly links = input<readonly NavbarLink[]>(WEBSITE_LINKS);
}
