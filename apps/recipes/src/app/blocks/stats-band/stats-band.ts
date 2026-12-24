import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { VoltSeparator } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

interface Figure {
  readonly value: number;
  /** The words that lead up to the figure, and those that follow it. */
  readonly before: string;
  readonly after: string;
}

/** Length of the count, in milliseconds. */
const DURATION = 1400;
const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);

/**
 * A sentence with its figures inside, each one next to the period it covers. The figures count up
 * once, the first time the sentence is scrolled into view.
 *
 * The server renders the final numbers. In the browser they start from zero only when the band is
 * still off screen and motion is allowed. Each figure keeps the width of its final value, so the
 * text around it does not move, and screen readers only ever get that final value.
 *
 * To adapt it, write the sentence in `figures`; it reads in order, with no other text in between.
 */
@Component({
  selector: 'app-stats-band',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSeparator],
  template: `
    <section class="@container bg-background px-4 py-20 @3xl:px-6">
      <div #band class="mx-auto max-w-5xl">
        <h2 class="sr-only">Saltworks in figures</h2>
        <p
          class="text-pretty text-2xl font-medium leading-snug tracking-tight text-muted-foreground @2xl:text-4xl @2xl:leading-snug @4xl:text-5xl @4xl:leading-tight"
        >
          @for (figure of figures; track figure.before; let i = $index) {
            {{ figure.before }}
            <span class="figure inline-grid font-bold tabular-nums text-foreground">
              <span class="sr-only">{{ format(figure.value) }}</span>
              <span class="invisible col-start-1 row-start-1" aria-hidden="true">{{
                format(figure.value)
              }}</span>
              <span class="counted col-start-1 row-start-1" aria-hidden="true">{{
                format(shown()[i])
              }}</span>
            </span>
            {{ figure.after }}
          }
        </p>
        <volt-separator class="mt-10" />
        <p class="mt-4 text-sm text-muted-foreground">
          Counted at the door and in the booking book. Updated on 1 March.
        </p>
      </div>
    </section>
  `,
})
export class StatsBand {
  private readonly band = viewChild.required('band', { read: ElementRef });
  private readonly destroyRef = inject(DestroyRef);

  protected readonly figures: readonly Figure[] = [
    { before: 'Last year', value: 48200, after: 'people came through the gate.' },
    { before: 'Since January,', value: 126, after: 'of them have made something in a workshop,' },
    { before: 'and this week', value: 9, after: 'have a key to the building.' },
  ];

  /** The figures on screen; the final values until a count starts. */
  protected readonly shown = signal(this.figures.map(figure => figure.value));

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const element = this.band().nativeElement as HTMLElement;
      const box = element.getBoundingClientRect();
      // Already on screen: counting now would only make visible numbers jump back to zero.
      if (box.top < innerHeight && box.bottom > 0) return;

      this.shown.set(this.figures.map(() => 0));
      const observer = new IntersectionObserver(
        entries => {
          if (!entries.some(entry => entry.isIntersecting)) return;
          observer.disconnect();
          this.count();
        },
        { threshold: 0.4 }
      );
      observer.observe(element);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected format(value: number): string {
    return Math.round(value).toLocaleString('en');
  }

  private count(): void {
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION);
      this.shown.set(this.figures.map(figure => figure.value * easeOut(progress)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    this.destroyRef.onDestroy(() => cancelAnimationFrame(frame));
  }
}
