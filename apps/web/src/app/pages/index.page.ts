import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LandingCta } from '../components/landing/landing-cta';
import { LandingHero } from '../components/landing/hero/landing-hero';
import { LandingInstall } from '../components/landing/install/landing-install';
import { LandingLive } from '../components/landing/live/landing-live';
import { LandingPlayground } from '../components/landing/playground/landing-playground';

/**
 * The landing page is a running order, nothing more. Each section owns its own copy,
 * data and motion in `src/app/components/landing/`, so a change to one of them never
 * means reading — or re-testing — the others.
 *
 * Five sections that answer a visitor's questions: what is it, how does it feel to use, can it look like
 * my brand, how do I install it, where next. How the CLI copy works step by step and the choice of
 * headless backend are in the Quickstart.
 *
 * Everything under the hero is in the server's HTML and wired up only when it is about to be seen, so a
 * phone does not hydrate them all before it answers the first tap.
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LandingHero, LandingLive, LandingPlayground, LandingInstall, LandingCta],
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
        <app-landing-live />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-playground />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-install />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-landing-cta />
      }
    </div>
  `,
})
export default class Home {}
