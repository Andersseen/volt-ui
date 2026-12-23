import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DEFAULT_FRAME, type PreviewFrame } from '../lib/preview-frame';
import { HeroSpotlight } from '../blocks/hero-spotlight/hero-spotlight';
import { HeroSplit } from '../blocks/hero-split/hero-split';
import { HeroRail } from '../blocks/hero-rail/hero-rail';
import { HeroProduct } from '../blocks/hero-product/hero-product';
import { HeroInstall } from '../blocks/hero-install/hero-install';
import { HeroGlyphs } from '../blocks/hero-glyphs/hero-glyphs';
import { BgParticleWave } from '../blocks/bg-particle-wave/bg-particle-wave';
import { BgLightThreads } from '../blocks/bg-light-threads/bg-light-threads';
import { BgGlyphField } from '../blocks/bg-glyph-field/bg-glyph-field';
import { FeatureTour } from '../blocks/feature-tour/feature-tour';
import { FeatureCarousel } from '../blocks/feature-carousel/feature-carousel';
import { ConfigPlayground } from '../blocks/config-playground/config-playground';
import { FeatureShowcase } from '../blocks/feature-showcase/feature-showcase';
import { ScrollStory } from '../blocks/scroll-story/scroll-story';
import { SourcePreview } from '../blocks/source-preview/source-preview';
import { FeatureBento } from '../blocks/feature-bento/feature-bento';
import { ServiceList } from '../blocks/service-list/service-list';
import { PricingTiers } from '../blocks/pricing-tiers/pricing-tiers';
import { TestimonialMarquee } from '../blocks/testimonial-marquee/testimonial-marquee';
import { ContactSplit } from '../blocks/contact-split/contact-split';
import { CtaMagnetic } from '../blocks/cta-magnetic/cta-magnetic';
import { AuthLogin } from '../blocks/auth-login/auth-login';
import { AppDashboard } from '../blocks/app-dashboard/app-dashboard';
import { FooterSitemap } from '../blocks/footer-sitemap/footer-sitemap';
import { NavbarMarketing } from '../blocks/navbar-marketing/navbar-marketing';
import { NavbarApp } from '../blocks/navbar-app/navbar-app';
import { PageHeader } from '../blocks/page-header/page-header';
import { HeaderEditorial } from '../blocks/header-editorial/header-editorial';
import { FooterCompact } from '../blocks/footer-compact/footer-compact';
import { ServicePanels } from '../blocks/service-panels/service-panels';
import { SwapStory } from '../blocks/swap-story/swap-story';
import { GalleryTabs } from '../blocks/gallery-tabs/gallery-tabs';
import { ContactMap } from '../blocks/contact-map/contact-map';
import { FooterCurtain } from '../blocks/footer-curtain/footer-curtain';
import { NavbarDocs } from '../blocks/navbar-docs/navbar-docs';
import { HeroWaitlist } from '../blocks/hero-waitlist/hero-waitlist';
import { BgDotRipple } from '../blocks/bg-dot-ripple/bg-dot-ripple';
import { FeatureGlowGrid } from '../blocks/feature-glow-grid/feature-glow-grid';
import { ServiceSteps } from '../blocks/service-steps/service-steps';
import { LogoCloud } from '../blocks/logo-cloud/logo-cloud';
import { StatsBand } from '../blocks/stats-band/stats-band';
import { PricingCompare } from '../blocks/pricing-compare/pricing-compare';
import { ContactFaq } from '../blocks/contact-faq/contact-faq';
import { CtaNewsletter } from '../blocks/cta-newsletter/cta-newsletter';
import { FooterColumns } from '../blocks/footer-columns/footer-columns';
import { AuthSignup } from '../blocks/auth-signup/auth-signup';
import { AppOrders } from '../blocks/app-orders/app-orders';
import { AdminDashboardLayout } from '../layouts/admin-dashboard/admin-dashboard';
import { AnalyticsLayout } from '../layouts/analytics/analytics';
import { ChatLayout } from '../layouts/chat/chat';
import { KanbanLayout } from '../layouts/kanban/kanban';
import { LoginLayout } from '../layouts/login/login';
import { ProfileLayout } from '../layouts/profile/profile';
import { SettingsLayout } from '../layouts/settings/settings';
import { SidebarLayout } from '../layouts/sidebar/sidebar';
import { SignUpLayout } from '../layouts/sign-up/sign-up';
import { TopNavLayout } from '../layouts/top-nav/top-nav';
import { AsyncSearchRecipe } from '../patterns/async-search/async-search';
import { ComponentExplorer } from '../patterns/component-explorer/component-explorer';
import { DataTableRecipe } from '../patterns/data-table/data-table';
import { LivePlayground } from '../patterns/live-playground/live-playground';
import { SectionNav } from '../patterns/section-nav/section-nav';
import { SettingsFormRecipe } from '../patterns/settings-form/settings-form';

/**
 * A real catalog entry, rendered at a desktop width and scaled down to its frame.
 *
 * Live, not a screenshot: it follows the visitor's theme (25 presets and dark mode), and it cannot
 * misrepresent the page behind it, because it is the same component.
 *
 * What keeps a page of them light:
 * - each entry sits in its own `@defer`, so its code is a separate file, loaded when it is shown;
 * - only the ones near the screen exist. The others are an empty frame of the final size, so nothing
 *   moves when they arrive, and they are removed (with their animations) once they are far again.
 *   `eager` is for the first ones of a page: the server renders them and they stay.
 *
 * The host is `inert`, which is what makes a card a single link: the entries contain real buttons and
 * inputs, and `inert` takes them out of the tab order, the accessibility tree and hit testing in one
 * attribute. `pointer-events-none` alone only covers the last of the three.
 */
@Component({
  selector: 'app-entry-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HeroSpotlight,
    HeroSplit,
    HeroRail,
    HeroProduct,
    HeroInstall,
    HeroGlyphs,
    BgParticleWave,
    BgLightThreads,
    BgGlyphField,
    FeatureTour,
    FeatureCarousel,
    ConfigPlayground,
    FeatureShowcase,
    ScrollStory,
    SourcePreview,
    FeatureBento,
    ServiceList,
    PricingTiers,
    TestimonialMarquee,
    ContactSplit,
    CtaMagnetic,
    AuthLogin,
    AppDashboard,
    FooterSitemap,
    NavbarMarketing,
    NavbarApp,
    PageHeader,
    HeaderEditorial,
    FooterCompact,
    ServicePanels,
    SwapStory,
    GalleryTabs,
    ContactMap,
    FooterCurtain,
    NavbarDocs,
    HeroWaitlist,
    BgDotRipple,
    FeatureGlowGrid,
    ServiceSteps,
    LogoCloud,
    StatsBand,
    PricingCompare,
    ContactFaq,
    CtaNewsletter,
    FooterColumns,
    AuthSignup,
    AppOrders,
    AdminDashboardLayout,
    AnalyticsLayout,
    ChatLayout,
    KanbanLayout,
    LoginLayout,
    ProfileLayout,
    SettingsLayout,
    SidebarLayout,
    SignUpLayout,
    TopNavLayout,
    AsyncSearchRecipe,
    ComponentExplorer,
    DataTableRecipe,
    LivePlayground,
    SectionNav,
    SettingsFormRecipe,
  ],
  host: {
    inert: '',
    'aria-hidden': 'true',
    class: 'pointer-events-none block h-full w-full select-none overflow-hidden',
    '[attr.data-fit]': 'frame().fit',
  },
  template: `
    @if (shown()) {
      <div class="stage" [style.--stage-width]="stageWidth()">
        @switch (id()) {
          @case ('blocks/hero') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-spotlight />
            }
          }
          @case ('blocks/hero-split') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-split />
            }
          }
          @case ('blocks/hero-rail') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-rail />
            }
          }
          @case ('blocks/hero-product') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-product />
            }
          }
          @case ('blocks/hero-install') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-install />
            }
          }
          @case ('blocks/hero-glyphs') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-glyphs />
            }
          }
          @case ('blocks/particle-wave') {
            @defer (on immediate; hydrate on viewport) {
              <app-bg-particle-wave />
            }
          }
          @case ('blocks/light-threads') {
            @defer (on immediate; hydrate on viewport) {
              <app-bg-light-threads />
            }
          }
          @case ('blocks/glyph-field') {
            @defer (on immediate; hydrate on viewport) {
              <app-bg-glyph-field />
            }
          }
          @case ('blocks/feature-tour') {
            @defer (on immediate; hydrate on viewport) {
              <app-feature-tour />
            }
          }
          @case ('blocks/feature-carousel') {
            @defer (on immediate; hydrate on viewport) {
              <app-feature-carousel />
            }
          }
          @case ('blocks/playground') {
            @defer (on immediate; hydrate on viewport) {
              <app-config-playground />
            }
          }
          @case ('blocks/feature-showcase') {
            @defer (on immediate; hydrate on viewport) {
              <app-feature-showcase />
            }
          }
          @case ('blocks/scroll-story') {
            @defer (on immediate; hydrate on viewport) {
              <app-scroll-story />
            }
          }
          @case ('blocks/source-preview') {
            @defer (on immediate; hydrate on viewport) {
              <app-source-preview />
            }
          }
          @case ('blocks/bento') {
            @defer (on immediate; hydrate on viewport) {
              <app-feature-bento />
            }
          }
          @case ('blocks/services') {
            @defer (on immediate; hydrate on viewport) {
              <app-service-list />
            }
          }
          @case ('blocks/pricing') {
            @defer (on immediate; hydrate on viewport) {
              <app-pricing-tiers />
            }
          }
          @case ('blocks/testimonials') {
            @defer (on immediate; hydrate on viewport) {
              <app-testimonial-marquee />
            }
          }
          @case ('blocks/contact') {
            @defer (on immediate; hydrate on viewport) {
              <app-contact-split />
            }
          }
          @case ('blocks/cta') {
            @defer (on immediate; hydrate on viewport) {
              <app-cta-magnetic />
            }
          }
          @case ('blocks/login') {
            @defer (on immediate; hydrate on viewport) {
              <app-auth-login />
            }
          }
          @case ('blocks/dashboard') {
            @defer (on immediate; hydrate on viewport) {
              <app-app-dashboard />
            }
          }
          @case ('blocks/footer') {
            @defer (on immediate; hydrate on viewport) {
              <app-footer-sitemap />
            }
          }
          @case ('blocks/navbar-marketing') {
            @defer (on immediate; hydrate on viewport) {
              <app-navbar-marketing />
            }
          }
          @case ('blocks/navbar-app') {
            @defer (on immediate; hydrate on viewport) {
              <app-navbar-app />
            }
          }
          @case ('blocks/page-header') {
            @defer (on immediate; hydrate on viewport) {
              <app-page-header />
            }
          }
          @case ('blocks/header-editorial') {
            @defer (on immediate; hydrate on viewport) {
              <app-header-editorial />
            }
          }
          @case ('blocks/footer-compact') {
            @defer (on immediate; hydrate on viewport) {
              <app-footer-compact />
            }
          }
          @case ('blocks/service-panels') {
            @defer (on immediate; hydrate on viewport) {
              <app-service-panels />
            }
          }
          @case ('blocks/swap-story') {
            @defer (on immediate; hydrate on viewport) {
              <app-swap-story />
            }
          }
          @case ('blocks/gallery-tabs') {
            @defer (on immediate; hydrate on viewport) {
              <app-gallery-tabs />
            }
          }
          @case ('blocks/contact-map') {
            @defer (on immediate; hydrate on viewport) {
              <app-contact-map />
            }
          }
          @case ('blocks/footer-curtain') {
            @defer (on immediate; hydrate on viewport) {
              <app-footer-curtain />
            }
          }
          @case ('blocks/navbar-docs') {
            @defer (on immediate; hydrate on viewport) {
              <app-navbar-docs />
            }
          }
          @case ('blocks/hero-waitlist') {
            @defer (on immediate; hydrate on viewport) {
              <app-hero-waitlist />
            }
          }
          @case ('blocks/dot-ripple') {
            @defer (on immediate; hydrate on viewport) {
              <app-bg-dot-ripple />
            }
          }
          @case ('blocks/glow-grid') {
            @defer (on immediate; hydrate on viewport) {
              <app-feature-glow-grid />
            }
          }
          @case ('blocks/service-steps') {
            @defer (on immediate; hydrate on viewport) {
              <app-service-steps />
            }
          }
          @case ('blocks/logo-cloud') {
            @defer (on immediate; hydrate on viewport) {
              <app-logo-cloud />
            }
          }
          @case ('blocks/stats-band') {
            @defer (on immediate; hydrate on viewport) {
              <app-stats-band />
            }
          }
          @case ('blocks/pricing-compare') {
            @defer (on immediate; hydrate on viewport) {
              <app-pricing-compare />
            }
          }
          @case ('blocks/contact-faq') {
            @defer (on immediate; hydrate on viewport) {
              <app-contact-faq />
            }
          }
          @case ('blocks/cta-newsletter') {
            @defer (on immediate; hydrate on viewport) {
              <app-cta-newsletter />
            }
          }
          @case ('blocks/footer-columns') {
            @defer (on immediate; hydrate on viewport) {
              <app-footer-columns />
            }
          }
          @case ('blocks/signup') {
            @defer (on immediate; hydrate on viewport) {
              <app-auth-signup />
            }
          }
          @case ('blocks/orders') {
            @defer (on immediate; hydrate on viewport) {
              <app-app-orders />
            }
          }
          @case ('layouts/admin-dashboard') {
            @defer (on immediate; hydrate on viewport) {
              <app-admin-dashboard-layout />
            }
          }
          @case ('layouts/analytics') {
            @defer (on immediate; hydrate on viewport) {
              <app-analytics-layout />
            }
          }
          @case ('layouts/chat') {
            @defer (on immediate; hydrate on viewport) {
              <app-chat-layout />
            }
          }
          @case ('layouts/kanban') {
            @defer (on immediate; hydrate on viewport) {
              <app-kanban-layout />
            }
          }
          @case ('layouts/login') {
            @defer (on immediate; hydrate on viewport) {
              <app-login-layout />
            }
          }
          @case ('layouts/profile') {
            @defer (on immediate; hydrate on viewport) {
              <app-profile-layout />
            }
          }
          @case ('layouts/settings') {
            @defer (on immediate; hydrate on viewport) {
              <app-settings-layout />
            }
          }
          @case ('layouts/sidebar') {
            @defer (on immediate; hydrate on viewport) {
              <app-sidebar-layout />
            }
          }
          @case ('layouts/sign-up') {
            @defer (on immediate; hydrate on viewport) {
              <app-sign-up-layout />
            }
          }
          @case ('layouts/top-nav') {
            @defer (on immediate; hydrate on viewport) {
              <app-top-nav-layout />
            }
          }
          @case ('recipes/async-search') {
            @defer (on immediate; hydrate on viewport) {
              <div class="p-10"><app-async-search-recipe /></div>
            }
          }
          @case ('recipes/component-explorer') {
            @defer (on immediate; hydrate on viewport) {
              <div class="p-10"><app-component-explorer /></div>
            }
          }
          @case ('recipes/data-table') {
            @defer (on immediate; hydrate on viewport) {
              <div class="p-10"><app-data-table-recipe /></div>
            }
          }
          @case ('recipes/live-playground') {
            @defer (on immediate; hydrate on viewport) {
              <div class="p-10"><app-live-playground /></div>
            }
          }
          @case ('recipes/section-nav') {
            @defer (on immediate; hydrate on viewport) {
              <div class="p-10"><app-section-nav contained /></div>
            }
          }
          @case ('recipes/settings-form') {
            @defer (on immediate; hydrate on viewport) {
              <div class="p-10"><app-settings-form-recipe /></div>
            }
          }
        }
      </div>
    }
  `,
  styleUrl: './entry-preview.css',
})
export class EntryPreview {
  /** Catalog id: `blocks/hero`, `layouts/kanban`, `recipes/data-table`. */
  readonly id = input.required<string>();
  readonly frame = input<PreviewFrame>(DEFAULT_FRAME);
  /** Rendered by the server and never removed: for the first previews of a page. */
  readonly eager = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly near = signal(false);
  protected readonly shown = computed(() => this.eager() || this.near());
  protected readonly stageWidth = computed(() => `${this.frame().width}px`);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Analog's dev server runs after-render hooks during SSR too, where there is no observer.
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    afterNextRender(() => {
      if (!isBrowser || this.eager()) return;
      const observer = new IntersectionObserver(
        entries => this.near.set(entries[entries.length - 1].isIntersecting),
        // Far enough to be ready before it scrolls into view.
        { rootMargin: '500px 0px' }
      );
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
