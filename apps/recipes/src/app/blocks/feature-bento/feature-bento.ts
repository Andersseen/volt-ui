import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { VoltBadge, VoltCard, VoltToggleGroup, VoltToggleGroupItem } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

interface Day {
  readonly name: string;
  readonly event: string;
  /** Marks the days on which something happens to the order. */
  readonly active: boolean;
}

interface Grind {
  readonly id: string;
  readonly label: string;
  readonly looksLike: string;
  readonly recipe: string;
  /** Diameter of the drawn grounds, in pixels. */
  readonly size: number;
}

const WEEK: readonly Day[] = [
  { name: 'Mon', event: 'Roast', active: true },
  { name: 'Tue', event: 'Post', active: true },
  { name: 'Wed', event: 'On its way', active: false },
  { name: 'Thu', event: 'Your table', active: true },
  { name: 'Fri', event: '', active: false },
  { name: 'Sat', event: 'At its best', active: true },
  { name: 'Sun', event: '', active: false },
];

const GRINDS: readonly Grind[] = [
  {
    id: 'espresso',
    label: 'Espresso',
    looksLike: 'Powdered sugar',
    recipe: '18 g in, 36 g out, 28 seconds',
    size: 3,
  },
  {
    id: 'moka',
    label: 'Moka',
    looksLike: 'Table salt',
    recipe: 'Fill the basket, do not press, low heat',
    size: 5,
  },
  {
    id: 'filter',
    label: 'V60',
    looksLike: 'Sea salt',
    recipe: '15 g, 250 g of water at 94 °C, 3 minutes',
    size: 8,
  },
  {
    id: 'press',
    label: 'French press',
    looksLike: 'Breadcrumbs',
    recipe: '30 g, 500 g of water, 4 minutes',
    size: 12,
  },
];

/**
 * A bento grid whose cards are pieces of the product: a calendar, a data sheet, a control that
 * works and a delivery route. Together they follow one order through a week.
 *
 * To adapt it, replace a card's contents with something your own product really shows. The spans on
 * each card (`@2xl:col-span-2`) decide the layout; keep the rows adding up to three columns.
 *
 * Cards light up around the pointer. `glow` writes the position straight to the element's style, so
 * hovering never runs change detection.
 */
@Component({
  selector: 'app-feature-bento',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltBadge, VoltCard, VoltToggleGroup, VoltToggleGroupItem],
  template: `
    <section class="@container bg-background px-4 py-20 @2xl:px-6 @2xl:py-24">
      <div class="mx-auto max-w-6xl">
        <h2
          class="max-w-2xl text-balance text-3xl font-bold tracking-tight @2xl:text-4xl @4xl:text-5xl"
        >
          Roasted Monday, on your table by Thursday.
        </h2>

        <div class="mt-10 grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
          <volt-card
            class="bento-card relative flex flex-col overflow-hidden p-6 @2xl:col-span-2"
            (pointermove)="glow($event)"
          >
            <span class="bento-fill" aria-hidden="true"></span>
            <h3 class="relative font-semibold tracking-tight">The week of an order</h3>
            <ol class="relative mt-6 grid flex-1 grid-cols-1 gap-2 @xl:grid-cols-7">
              @for (day of week; track day.name) {
                <li
                  class="flex items-baseline gap-3 rounded-lg border px-3 py-2 @xl:min-h-32 @xl:flex-col @xl:justify-between @xl:py-3"
                  [class]="day.active ? 'border-primary/40 bg-primary/10' : 'border-border'"
                >
                  <span class="w-9 font-mono text-xs text-muted-foreground">{{ day.name }}</span>
                  <span class="text-sm font-medium leading-5">{{ day.event }}</span>
                </li>
              }
            </ol>
          </volt-card>

          <volt-card class="bento-card relative overflow-hidden p-6" (pointermove)="glow($event)">
            <span class="bento-fill" aria-hidden="true"></span>
            <div class="relative flex items-start justify-between gap-3">
              <h3 class="font-semibold tracking-tight">Sidama Bensa</h3>
              <volt-badge variant="secondary">Washed</volt-badge>
            </div>
            <dl class="relative mt-5 divide-y divide-border text-sm">
              @for (fact of bean; track fact.label) {
                <div class="flex justify-between gap-4 py-2.5">
                  <dt class="text-muted-foreground">{{ fact.label }}</dt>
                  <dd class="text-right font-medium">{{ fact.value }}</dd>
                </div>
              }
            </dl>
          </volt-card>

          <volt-card
            class="bento-card relative flex flex-col overflow-hidden p-6"
            (pointermove)="glow($event)"
          >
            <span class="bento-fill" aria-hidden="true"></span>
            <h3 class="relative font-semibold tracking-tight">Ground for what you own</h3>
            <volt-toggle-group
              type="single"
              class="relative mt-4 flex-wrap self-start"
              [allowDeselection]="false"
              [value]="[grind().id]"
              (valueChange)="pick($event)"
              aria-label="Brewing method"
            >
              @for (option of grinds; track option.id) {
                <volt-toggle-group-item [value]="option.id" size="sm">{{
                  option.label
                }}</volt-toggle-group-item>
              }
            </volt-toggle-group>

            <div
              class="relative mt-5 flex h-12 items-center gap-1.5 overflow-hidden"
              aria-hidden="true"
            >
              @for (ground of grounds; track $index) {
                <span
                  class="ground"
                  [style.--size]="grind().size + 'px'"
                  [style.--drop]="ground"
                ></span>
              }
            </div>
            <p class="relative mt-auto pt-4 text-sm" aria-live="polite">
              <span class="block font-medium">{{ grind().looksLike }}</span>
              <span class="text-muted-foreground">{{ grind().recipe }}</span>
            </p>
          </volt-card>

          <volt-card
            class="bento-card relative flex flex-col overflow-hidden p-6 @2xl:col-span-2"
            (pointermove)="glow($event)"
          >
            <span class="bento-fill" aria-hidden="true"></span>
            <div class="relative flex flex-wrap items-baseline justify-between gap-2">
              <h3 class="font-semibold tracking-tight">Where bag 0612 is now</h3>
              <p class="font-mono text-xs text-muted-foreground">Wed, 21:40</p>
            </div>
            <ol class="route relative my-auto grid gap-6 pt-8 @xl:grid-cols-4 @xl:gap-3 @xl:pt-4">
              @for (stop of route; track stop.place) {
                <li
                  class="stop relative pl-7 @xl:pl-0 @xl:pt-7"
                  [attr.data-state]="stop.state"
                  [attr.aria-current]="stop.state === 'now' ? 'step' : null"
                >
                  <p class="text-sm font-medium">{{ stop.place }}</p>
                  <p class="mt-0.5 text-xs text-muted-foreground">{{ stop.when }}</p>
                </li>
              }
            </ol>
          </volt-card>
        </div>
      </div>
    </section>
  `,
  styles: `
    .bento-card {
      --gx: 50%;
      --gy: 50%;
    }

    .bento-fill {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      opacity: 0;
      pointer-events: none;
      transition: opacity 320ms ease;
      background: radial-gradient(
        340px circle at var(--gx) var(--gy),
        color-mix(in oklch, var(--primary) 12%, transparent),
        transparent 62%
      );
    }

    .bento-card:hover .bento-fill,
    .bento-card:focus-within .bento-fill {
      opacity: 1;
    }

    .ground {
      width: var(--size);
      height: var(--size);
      flex-shrink: 0;
      border-radius: 35% 45% 40% 50%;
      background: color-mix(in oklch, var(--primary) 65%, var(--foreground));
      translate: 0 calc(var(--drop) * 1px);
      transition:
        width 300ms ease,
        height 300ms ease;
    }

    /* The line from each stop to the next. */
    .stop::before {
      content: '';
      position: absolute;
      left: 0.3125rem;
      top: 0.75rem;
      bottom: -2rem;
      width: 2px;
      background: var(--border);
    }

    .stop:last-child::before {
      display: none;
    }

    .stop::after {
      content: '';
      position: absolute;
      left: 0;
      top: 0.3rem;
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 9999px;
      border: 2px solid var(--border);
      background: var(--card);
    }

    .stop[data-state='done']::before,
    .stop[data-state='done']::after {
      background: var(--primary);
      border-color: var(--primary);
    }

    .stop[data-state='now']::after {
      border-color: var(--primary);
      box-shadow: 0 0 0 4px color-mix(in oklch, var(--primary) 20%, transparent);
    }

    @container (min-width: 36rem) {
      .stop::before {
        left: 0;
        right: -0.75rem;
        top: 0.625rem;
        bottom: auto;
        width: auto;
        height: 2px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .bento-fill,
      .ground {
        transition: none;
      }
    }
  `,
})
export class FeatureBento {
  protected readonly week = WEEK;
  protected readonly grinds = GRINDS;
  /** Vertical offsets of the drawn grounds, so they do not sit in a straight line. */
  protected readonly grounds = [0, 6, -5, 3, -8, 7, -2, 9, -6, 2, 8, -4, 5, -7, 1, 6, -3, 4];

  protected readonly bean = [
    { label: 'Grown by', value: '312 families near Bensa' },
    { label: 'Altitude', value: '1,950 m' },
    { label: 'Tastes of', value: 'Peach, jasmine, black tea' },
    { label: 'Picked', value: 'December' },
  ];

  protected readonly route = [
    { place: 'Roastery', when: 'Tue, 16:10', state: 'done' },
    { place: 'Sorting office', when: 'Wed, 21:40', state: 'now' },
    { place: 'Your postman', when: 'Thu morning', state: 'next' },
    { place: 'Your door', when: 'Thu, before 14:00', state: 'next' },
  ];

  private readonly selected = signal('filter');
  protected readonly grind = computed(
    () => GRINDS.find(option => option.id === this.selected()) ?? GRINDS[0]
  );

  protected pick(value: readonly string[]): void {
    if (value[0]) this.selected.set(value[0]);
  }

  /** Writes the pointer position into the hovered card, in card-relative pixels. */
  protected glow(event: PointerEvent): void {
    const card = event.currentTarget as HTMLElement;
    const box = card.getBoundingClientRect();

    card.style.setProperty('--gx', `${event.clientX - box.left}px`);
    card.style.setProperty('--gy', `${event.clientY - box.top}px`);
  }
}
