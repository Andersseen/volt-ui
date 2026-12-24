import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { VoltButton } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

/**
 * Hero with one product in it, lit by a spotlight that follows the pointer.
 *
 * `moveSpotlight` writes the pointer position to `--spot-x` / `--spot-y` on the host, so moving the
 * light never runs change detection. Until the pointer arrives, and after it leaves, the light rests
 * on the product: `--rest-x` / `--rest-y` in the styles say where that is in each layout.
 *
 * To adapt it, replace the bag with a photo or drawing of your product and keep the light layer on
 * top of it. The entrance is CSS, so it starts at first paint and stops for reduced motion.
 */
@Component({
  selector: 'app-hero-spotlight',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltButton],
  host: {
    class: 'hero block',
    '(pointermove)': 'moveSpotlight($event)',
    '(pointerleave)': 'resetSpotlight()',
  },
  template: `
    <section
      class="@container relative isolate overflow-hidden bg-muted/40 px-4 py-16 @2xl:px-6 @3xl:py-20"
    >
      <div
        class="mx-auto grid max-w-6xl items-center gap-12 @3xl:grid-cols-[1.1fr_0.9fr] @3xl:gap-8"
      >
        <div class="rise relative z-10">
          <h1
            class="max-w-xl text-balance text-4xl font-bold leading-[1.05] tracking-tight @3xl:text-5xl @5xl:text-6xl"
          >
            This month: a washed Sidama from Bensa.
          </h1>
          <p class="mt-6 max-w-md text-lg leading-8 text-muted-foreground">
            It tastes of peach and jasmine, and it is gone when the 40 sacks are.
          </p>
          <volt-button size="lg" class="mt-8">Get this bag</volt-button>
        </div>

        <figure class="rise rise-late mx-auto w-full max-w-72">
          <div class="bag relative mx-auto aspect-[5/7] w-56 @3xl:w-64">
            <span class="bag-fold" aria-hidden="true"></span>
            <div class="bag-label">
              <p class="text-xs">Harbor Roasters</p>
              <p class="mt-3 text-2xl font-bold leading-none tracking-tight">Sidama<br />Bensa</p>
              <dl class="mt-5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                @for (fact of facts; track fact.label) {
                  <dt class="opacity-70">{{ fact.label }}</dt>
                  <dd class="text-right font-medium">{{ fact.value }}</dd>
                }
              </dl>
            </div>
          </div>
          <figcaption class="relative z-10 mt-6 flex items-baseline justify-between gap-4 text-sm">
            <span class="text-muted-foreground">250 g, posted on Tuesday</span>
            <span class="text-xl font-semibold tabular-nums">&dollar;15</span>
          </figcaption>
        </figure>
      </div>

      <div class="hero-spotlight pointer-events-none absolute inset-0" aria-hidden="true"></div>
    </section>
  `,
  styles: `
    .bag {
      border-radius: 0.5rem 0.5rem 0.9rem 0.9rem;
      background:
        linear-gradient(90deg, rgb(0 0 0 / 0.28), transparent 14% 84%, rgb(0 0 0 / 0.32)),
        color-mix(in oklch, var(--primary) 72%, black);
      box-shadow: 0 2.5rem 3rem -1.5rem rgb(0 0 0 / 0.45);
    }

    /* The rolled top of the bag, with its tin tie. */
    .bag-fold {
      position: absolute;
      inset: 0 0 auto;
      height: 11%;
      border-radius: 0.5rem 0.5rem 0.15rem 0.15rem;
      background:
        linear-gradient(transparent 62%, rgb(0 0 0 / 0.35)),
        color-mix(in oklch, var(--primary) 60%, black);
    }

    .bag-fold::after {
      content: '';
      position: absolute;
      inset: 34% -3% auto;
      height: 0.4rem;
      border-radius: 9999px;
      background: color-mix(in oklch, var(--primary) 20%, white);
    }

    .bag-label {
      position: absolute;
      inset: 28% 11% auto;
      padding: 1rem;
      border-radius: 0.25rem;
      background: #f6f1e7;
      color: #2a211a;
    }

    /* On top of the bag, so the light changes the bag's own colours. */
    .hero-spotlight {
      --rest-x: 50%;
      --rest-y: 68%;
      background: radial-gradient(
        460px circle at var(--spot-x, var(--rest-x)) var(--spot-y, var(--rest-y)),
        color-mix(in oklch, var(--primary) 14%, rgb(255 255 255 / 0.2)),
        transparent 68%
      );
    }

    @container (min-width: 48rem) {
      .hero-spotlight {
        --rest-x: 74%;
        --rest-y: 40%;
      }
    }

    .rise {
      animation: rise 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .rise-late {
      animation-delay: 140ms;
    }

    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .rise {
        animation: none;
      }
    }
  `,
})
export class HeroSpotlight {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly facts = [
    { label: 'Country', value: 'Ethiopia' },
    { label: 'Altitude', value: '1,950 m' },
    { label: 'Process', value: 'Washed' },
    { label: 'Roasted', value: 'Monday' },
  ];

  /** Pointer position in host-relative percentages, written straight to the element. */
  protected moveSpotlight(event: PointerEvent): void {
    const element = this.host.nativeElement;
    const box = element.getBoundingClientRect();

    element.style.setProperty('--spot-x', `${((event.clientX - box.left) / box.width) * 100}%`);
    element.style.setProperty('--spot-y', `${((event.clientY - box.top) / box.height) * 100}%`);
  }

  /** Without the two properties the light goes back to rest on the product. */
  protected resetSpotlight(): void {
    const element = this.host.nativeElement;

    element.style.removeProperty('--spot-x');
    element.style.removeProperty('--spot-y');
  }
}
