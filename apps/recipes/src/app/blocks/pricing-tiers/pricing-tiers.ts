import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { LmnCheckIcon } from 'lumen-icons';
import { VoltBadge, VoltButton, VoltCard, VoltSwitch } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

export interface Tier {
  readonly name: string;
  readonly blurb: string;
  readonly monthly: number;
  readonly annual: number;
  readonly cta: string;
  readonly featured: boolean;
  readonly features: readonly string[];
}

const DEFAULT_TIERS: readonly Tier[] = [
  {
    name: 'Solo',
    blurb: 'One project and the domain it lives on.',
    monthly: 0,
    annual: 0,
    cta: 'Start with one project',
    featured: false,
    features: [
      'One project',
      'A preview address for every branch',
      'Logs kept for 3 days',
      'Community support',
    ],
  },
  {
    name: 'Studio',
    blurb: 'A handful of client sites, or one product in several parts.',
    monthly: 24,
    annual: 19,
    cta: 'Try Studio for 14 days',
    featured: true,
    features: [
      'Ten projects',
      'Roll back to any deploy',
      'Logs kept for 30 days',
      'Build cache shared between projects',
      'Email support',
    ],
  },
  {
    name: 'Company',
    blurb: 'Many projects, and someone who has to sign off on them.',
    monthly: 79,
    annual: 63,
    cta: 'Talk to us',
    featured: false,
    features: [
      'Unlimited projects',
      'Single sign-on and audit log',
      'Logs kept for a year',
      'An engineer you know by name',
    ],
  },
];

/**
 * Three-tier pricing with an annual/monthly switch.
 *
 * The two price branches are not redundant markup. Interpolating one number would swap
 * the text in place, silently, and flipping the switch would feel like it did nothing.
 * A control-flow branch destroys the old node and creates a new one, and a new node
 * replays its CSS entrance — which is the animation, for free and without a keyframe
 * that has to know what the previous price was.
 *
 * The featured tier is scaled up in the layout rather than merely tinted, so which plan
 * the page is selling still reads in greyscale.
 */
@Component({
  selector: 'app-pricing-tiers',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltCard, VoltButton, VoltBadge, VoltSwitch, LmnCheckIcon],
  template: `
    <section class="@container bg-background px-4 py-20 @2xl:px-6 @2xl:py-24">
      <div class="mx-auto max-w-5xl">
        <div class="text-center">
          <h2 class="text-balance text-3xl font-bold tracking-tight @2xl:text-4xl">
            {{ heading() }}
          </h2>
          <p class="mx-auto mt-4 max-w-xl text-balance text-lg text-muted-foreground">
            {{ description() }}
          </p>
        </div>

        <!-- Both labels point at the switch, so the whole control is clickable rather
             than just the 40px track. The id has to be a binding rather than a static
             attribute: a static one is rendered on the <volt-switch> host *as well as*
             passed to the input, and the labels would then point at the custom element —
             which is not labelable, so clicking them would quietly do nothing. -->
        <div class="mt-10 flex flex-wrap items-center justify-center gap-3">
          <label
            for="billing-period"
            class="cursor-pointer text-sm transition-colors"
            [class]="annual() ? 'text-muted-foreground' : 'font-medium text-foreground'"
          >
            Monthly
          </label>
          <volt-switch
            [id]="'billing-period'"
            ariaLabel="Bill annually"
            [checked]="annual()"
            (checkedChange)="annual.set($event)"
          />
          <label
            for="billing-period"
            class="cursor-pointer text-sm transition-colors"
            [class]="annual() ? 'font-medium text-foreground' : 'text-muted-foreground'"
          >
            Annual
          </label>
          <volt-badge
            variant="secondary"
            class="save-badge bg-success/10 text-success"
            [class.is-on]="annual()"
          >
            Save 20%
          </volt-badge>
        </div>

        <div class="mt-12 grid items-start gap-6 @4xl:grid-cols-3">
          @for (tier of tiers(); track tier.name) {
            <volt-card
              class="tier relative p-8 transition-all duration-300 motion-safe:hover:-translate-y-1.5 hover:shadow-lg"
              [class]="tier.featured ? 'tier-featured' : ''"
            >
              @if (tier.featured) {
                <span class="tier-ring" aria-hidden="true"></span>
                <volt-badge class="absolute -top-3 left-1/2 -translate-x-1/2 shadow-sm">
                  Most popular
                </volt-badge>
              }

              <div class="relative">
                <h3 class="font-semibold tracking-tight">{{ tier.name }}</h3>
                <p class="mt-1 text-sm text-muted-foreground">{{ tier.blurb }}</p>

                <p class="mt-6 flex items-baseline gap-1">
                  <!-- The branch is what makes the number animate; see the note on the
                       class. tabular-nums keeps the row from twitching as digits change. -->
                  @if (annual()) {
                    <span class="price text-4xl font-bold tracking-tight tabular-nums">
                      &dollar;{{ tier.annual }}
                    </span>
                  } @else {
                    <span class="price text-4xl font-bold tracking-tight tabular-nums">
                      &dollar;{{ tier.monthly }}
                    </span>
                  }
                  <span class="text-sm text-muted-foreground">/ month</span>
                </p>

                <!-- Fixed height: the yearly line only exists on paid plans under annual
                     billing, and letting it appear would shove three cards around. -->
                <p class="mt-1 h-5 text-xs text-muted-foreground">
                  @if (annual() && tier.monthly > 0) {
                    <span class="price">billed &dollar;{{ tier.annual * 12 }} yearly</span>
                  }
                </p>

                <volt-button
                  class="mt-6 w-full"
                  size="lg"
                  [variant]="tier.featured ? 'solid' : 'outline'"
                >
                  {{ tier.cta }}
                </volt-button>

                <ul class="mt-8 space-y-3 text-sm">
                  @for (feature of tier.features; track feature) {
                    <li class="flex items-start gap-2.5">
                      <span
                        class="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"
                      >
                        <lmn-check [size]="12" />
                      </span>
                      <span class="text-muted-foreground">{{ feature }}</span>
                    </li>
                  }
                </ul>
              </div>
            </volt-card>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    /* Tailwind v4 drives translate and scale through their own CSS properties, so setting
       scale here composes with the card's hover lift instead of overwriting it. Lifting a
       tier out of the row only means something while there is a row, so it collapses once
       the cards stack — and it asks the container, not the viewport, because the row is
       gone at 56rem of section width whatever the window is doing. */
    @container (min-width: 56rem) {
      .tier-featured {
        scale: 1.04;
      }
    }

    .tier-ring {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1px;
      background: linear-gradient(
        160deg,
        color-mix(in oklch, var(--primary) 85%, transparent),
        transparent 55%
      );
      /* Keep only the 1px padding band, so the card gets a gradient border without an
         extra wrapper element. */
      mask:
        linear-gradient(black, black) content-box,
        linear-gradient(black, black);
      mask-composite: exclude;
      -webkit-mask:
        linear-gradient(black, black) content-box,
        linear-gradient(black, black);
      -webkit-mask-composite: xor;
      pointer-events: none;
    }

    /* Replayed every time the node is recreated, which is every time the price changes. */
    .price {
      animation: price-in 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .save-badge {
      opacity: 0;
      translate: -6px 0;
      scale: 0.9;
      transition:
        opacity 260ms cubic-bezier(0.22, 1, 0.36, 1),
        translate 260ms cubic-bezier(0.22, 1, 0.36, 1),
        scale 260ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .save-badge.is-on {
      opacity: 1;
      translate: none;
      scale: 1;
    }

    @keyframes price-in {
      from {
        opacity: 0;
        translate: 0 8px;
      }
      to {
        opacity: 1;
        translate: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .price {
        animation: none;
      }

      .save-badge {
        transition: opacity 260ms ease;
        translate: none;
        scale: 1;
      }
    }
  `,
})
export class PricingTiers {
  readonly heading = input('Pay per project, not per seat.');
  readonly description = input(
    'Everyone on the team can deploy, roll back and read the logs, on every plan.'
  );
  readonly tiers = input<readonly Tier[]>(DEFAULT_TIERS);

  protected readonly annual = signal(true);
}
