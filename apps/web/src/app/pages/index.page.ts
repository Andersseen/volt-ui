import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LandingBackends } from '../components/landing/backends/landing-backends';
import { LandingCta } from '../components/landing/landing-cta';
import { LandingHero } from '../components/landing/hero/landing-hero';
import { LandingPlayground } from '../components/landing/playground/landing-playground';
import { LandingProofPoints } from '../components/landing/landing-proof-points';
import { LandingRecipes } from '../components/landing/recipes/landing-recipes';
import { LandingShowcase } from '../components/landing/showcase/landing-showcase';
import { LandingSteps } from '../components/landing/steps/landing-steps';

/**
 * The landing page is a running order, nothing more. Each section owns its own copy,
 * data and motion in `src/app/components/landing/`, so a change to one of them never
 * means reading — or re-testing — the others.
 *
 * The order answers a visitor's questions: what is it, what does it look like (real components), why
 * trust it, how it works. The choice of headless backend has a good default, so it comes last.
 *
 * Everything under the hero is in the server's HTML and wired up only when it is about to be seen, so a
 * phone does not hydrate 17 screens before it answers the first tap.
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LandingHero,
    LandingShowcase,
    LandingProofPoints,
    LandingPlayground,
    LandingSteps,
    LandingRecipes,
    LandingBackends,
    LandingCta,
  ],
  template: `
    <!-- Ambient light: landing only, so documentation reads on a plain background. -->
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        class="absolute -top-[20%] -left-[10%] h-[50%] w-[50%] rounded-[100%] bg-primary/20 opacity-50 mix-blend-screen blur-[120px]"
      ></div>
      <div
        class="absolute top-[60%] -right-[10%] h-[60%] w-[40%] rounded-[100%] bg-primary/20 opacity-30 mix-blend-screen blur-[120px]"
      ></div>
    </div>
    <div class="relative z-10 overflow-x-clip">
      <app-landing-hero />
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-showcase />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-proof-points />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-playground />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-steps />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-recipes />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-backends />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-cta />
      }
    </div>
  `,
})
export default class Home {}
