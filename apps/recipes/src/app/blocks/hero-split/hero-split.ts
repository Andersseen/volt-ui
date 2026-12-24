import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { LmnArrowRightIcon, LmnCheckIcon, LmnLoaderIcon } from 'lumen-icons';
import {
  VoltBadge,
  VoltButton,
  VoltCard,
  VoltProgress,
  VoltProgressLabel,
  VoltProgressValue,
} from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

interface Step {
  readonly label: string;
  readonly detail: string;
}

const STEPS: readonly Step[] = [
  { label: 'Install', detail: '6 s' },
  { label: 'Build', detail: '19 s' },
  { label: 'Test', detail: '11 s' },
  { label: 'Release', detail: '5 s' },
];

/** How long each step holds before the panel advances. */
const STEP_MS = 2200;

/**
 * Split hero where the product does the talking: a deploy that runs beside a short headline.
 *
 * The panel moves through `STEPS` on its own. The timer starts in `afterNextRender`, so never on the
 * server, and stops on destroy. With reduced motion it does not start: the panel shows the finished
 * deploy. To adapt it, replace `STEPS` with your own process, or drive `active` from real data.
 */
@Component({
  selector: 'app-hero-split',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltBadge,
    VoltButton,
    VoltCard,
    VoltProgress,
    VoltProgressLabel,
    VoltProgressValue,
    LmnArrowRightIcon,
    LmnCheckIcon,
    LmnLoaderIcon,
  ],
  host: {
    class: 'block',
    '(pointermove)': 'straighten()',
    '(pointerleave)': 'tilt()',
  },
  template: `
    <section
      class="@container relative overflow-hidden bg-background px-4 py-20 @2xl:px-6 @2xl:py-28"
    >
      <div class="relative mx-auto grid max-w-6xl items-center gap-12 @4xl:grid-cols-[0.8fr_1.2fr]">
        <div class="min-w-0">
          <h1 class="text-balance text-4xl font-bold leading-[1.05] tracking-tight @2xl:text-5xl">
            Your last commit is live in 41 seconds.
          </h1>

          <p class="mt-6 max-w-lg text-balance text-lg leading-8 text-muted-foreground">
            Push to main and Tramo installs, builds, tests and releases it. If a test fails, what
            was live stays live.
          </p>

          <div
            class="mt-9 flex flex-col gap-3 @md:flex-row @4xl:flex-col @4xl:items-start @5xl:flex-row"
          >
            <volt-button size="lg" class="group w-full whitespace-nowrap @md:w-auto">
              Connect a repository
              <lmn-arrow-right
                slot="trailing"
                [size]="16"
                class="transition-transform duration-300 motion-safe:group-hover:translate-x-1"
              />
            </volt-button>
            <volt-button variant="outline" size="lg" class="w-full whitespace-nowrap @md:w-auto">
              See a real log
            </volt-button>
          </div>
        </div>

        <div class="panel-stage">
          <volt-card class="panel relative overflow-hidden p-6 shadow-lg @2xl:p-8">
            <div class="flex items-center justify-between gap-4">
              <div class="flex items-center gap-2">
                <span class="live h-2 w-2 rounded-full bg-success" aria-hidden="true"></span>
                <p class="font-medium">Fix the total on an empty cart</p>
              </div>
              <volt-badge variant="secondary" class="shrink-0 font-mono">a41f09c</volt-badge>
            </div>

            <volt-progress class="mt-5" [value]="progress()">
              <volt-progress-label class="text-sm text-muted-foreground">
                {{ done() ? 'Deployed' : 'Deploying' }}
              </volt-progress-label>
              <volt-progress-value class="text-sm tabular-nums text-muted-foreground">
                {{ progress() }}%
              </volt-progress-value>
            </volt-progress>

            <!-- aria-live so the announcement matches what the panel is showing, rather
                 than four list items silently swapping icons. -->
            <ol class="mt-5 space-y-1" aria-live="polite">
              @for (step of steps; track step.label; let i = $index) {
                <li
                  class="flex items-center gap-3 rounded-md px-3 py-3 transition-colors duration-300"
                  [class]="i === active() ? 'bg-muted/60' : ''"
                >
                  <span class="flex h-5 w-5 shrink-0 items-center justify-center">
                    @if (i < active() || done()) {
                      <span
                        class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-success/15 text-success"
                      >
                        <lmn-check [size]="12" />
                      </span>
                    } @else if (i === active()) {
                      <lmn-loader [size]="14" class="spin text-primary" />
                    } @else {
                      <span class="h-1.5 w-1.5 rounded-full bg-border"></span>
                    }
                  </span>
                  <span
                    class="flex-1 transition-colors duration-300"
                    [class]="i <= active() || done() ? 'text-foreground' : 'text-muted-foreground'"
                  >
                    {{ step.label }}
                  </span>
                  <span class="font-mono text-sm tabular-nums text-muted-foreground">{{
                    step.detail
                  }}</span>
                </li>
              }
            </ol>

            <p class="mt-4 border-t border-border px-3 pt-4 font-mono text-sm">
              <span [class]="done() ? 'text-success' : 'text-muted-foreground'">{{
                done() ? 'live' : 'next'
              }}</span>
              shop.example.com
            </p>
          </volt-card>
        </div>
      </div>
    </section>
  `,
  styles: `
    /* The tilt is on a child of the perspective holder, because perspective applies to an
       element's children rather than to itself. */
    .panel-stage {
      perspective: 1600px;
    }

    .panel {
      transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* Only tilt where there is room for it. On a stacked layout the panel is the whole
       width and a rotation just makes one edge blurry. Container query, not a media one:
       what decides is how wide this section is, not how wide the window is. */
    @container (min-width: 56rem) {
      .panel {
        transform: rotateY(-7deg) rotateX(3deg);
      }

      .panel-stage.is-near .panel {
        transform: rotateY(0deg) rotateX(0deg);
      }
    }

    .live {
      animation: pulse 2s ease-in-out infinite;
    }

    .spin {
      animation: spin 900ms linear infinite;
    }

    @keyframes pulse {
      0%,
      100% {
        opacity: 1;
        scale: 1;
      }
      50% {
        opacity: 0.45;
        scale: 0.85;
      }
    }

    @keyframes spin {
      to {
        rotate: 360deg;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .panel {
        transition: none;
        transform: none;
      }

      .live,
      .spin {
        animation: none;
      }
    }
  `,
})
export class HeroSplit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly steps = STEPS;
  protected readonly active = signal(0);
  /** One extra tick past the last step, which is the "everything finished" state. */
  protected readonly done = computed(() => this.active() >= STEPS.length);
  protected readonly progress = computed(() =>
    Math.min(100, Math.round((this.active() / STEPS.length) * 100))
  );

  constructor() {
    // afterNextRender never runs on the server, which is the guard: an interval started
    // during server rendering would neither fire nor be cleaned up.
    afterNextRender(() => this.run());
  }

  private run(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.active.set(STEPS.length);
      return;
    }

    const timer = window.setInterval(() => {
      this.active.update(step => (step >= STEPS.length ? 0 : step + 1));
    }, STEP_MS);

    this.destroyRef.onDestroy(() => window.clearInterval(timer));
  }

  /** Straightening the panel as the pointer arrives reads as the product turning to face you. */
  protected straighten(): void {
    this.host.nativeElement.querySelector('.panel-stage')?.classList.add('is-near');
  }

  protected tilt(): void {
    this.host.nativeElement.querySelector('.panel-stage')?.classList.remove('is-near');
  }
}
