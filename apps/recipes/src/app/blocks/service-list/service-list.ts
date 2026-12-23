import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltButton, VoltSeparator } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

interface Activity {
  readonly day: string;
  readonly weekday: string;
  /** The same date for `<time>`, as month and day. */
  readonly date: string;
  readonly title: string;
  readonly room: string;
  readonly time: string;
  /** Places still free. Zero shows the activity as full. */
  readonly places: number;
  readonly detail: string;
  readonly bring: readonly string[];
}

/**
 * A programme: one row per activity with its date, room and free places. Pointing at a row, or
 * reaching it with the keyboard, opens its detail.
 *
 * The detail opens by animating `grid-template-rows` from `0fr` to `1fr`, so its height never has to be
 * measured. It is never `display: none`: a screen reader finds it whether the row is open or not. On
 * touch screens, where nothing can hover, every row stays open.
 *
 * To adapt it, fill `activities` and point each title at its own page.
 */
@Component({
  selector: 'app-service-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltButton, VoltSeparator],
  template: `
    <section class="@container bg-background px-4 py-20 @2xl:px-6 @2xl:py-24">
      <div class="mx-auto max-w-5xl">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <h2 class="text-balance text-3xl font-bold tracking-tight @2xl:text-5xl">
            What is on in March
          </h2>
          <volt-button variant="outline">Full programme</volt-button>
        </div>

        <volt-separator class="mt-10" />

        <ul class="service-list">
          @for (activity of activities; track activity.date) {
            <li class="service">
              <div
                class="grid grid-cols-[4.5rem_1fr] gap-x-4 py-6 @2xl:grid-cols-[5rem_1fr_9rem] @2xl:gap-x-8"
              >
                <time [attr.datetime]="activity.date" class="service-date">
                  <span class="block text-4xl font-bold leading-none tabular-nums @2xl:text-5xl">{{
                    activity.day
                  }}</span>
                  <span class="mt-1.5 block text-sm text-muted-foreground">{{
                    activity.weekday
                  }}</span>
                </time>

                <div class="min-w-0">
                  <h3 class="text-xl font-semibold tracking-tight @2xl:text-2xl">
                    <a href="#" class="service-link" (click)="$event.preventDefault()">
                      {{ activity.title }}
                    </a>
                  </h3>
                  <p class="mt-1.5 text-sm text-muted-foreground @2xl:text-base">
                    {{ activity.room }}, {{ activity.time }}
                  </p>

                  <div class="service-detail">
                    <div class="min-h-0 overflow-hidden">
                      <p class="max-w-prose pt-4 text-sm leading-6">{{ activity.detail }}</p>
                      <p class="mt-3 text-sm font-medium">Bring</p>
                      <ul class="mt-1 list-disc pl-5 text-sm leading-6 text-muted-foreground">
                        @for (item of activity.bring; track item) {
                          <li>{{ item }}</li>
                        }
                      </ul>
                    </div>
                  </div>
                </div>

                <p
                  class="col-start-2 mt-3 text-sm @2xl:col-start-3 @2xl:mt-1 @2xl:text-right"
                  [class.text-muted-foreground]="!activity.places"
                >
                  @if (activity.places) {
                    <span class="font-semibold tabular-nums">{{ activity.places }}</span> places
                    free
                  } @else {
                    Full
                  }
                </p>
              </div>

              @if (!$last) {
                <volt-separator />
              }
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    .service-list {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    /* Dimming the rest is what makes the open row read as chosen rather than as merely
       taller. Scoped to pointer hover on the list, so it never fires on touch, where
       there is no hover and every row would be dimmed at once. */
    @media (hover: hover) {
      .service-list:hover .service:not(:hover) {
        opacity: 0.5;
      }
    }

    .service {
      transition: opacity 300ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* 0fr to 1fr animates to a height nobody had to measure. The child needs min-height:0
       and overflow:hidden or it refuses to be squashed below its content. */
    .service-detail {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .service:hover .service-detail,
    .service:focus-within .service-detail {
      grid-template-rows: 1fr;
    }

    @media (hover: none) {
      .service-detail {
        grid-template-rows: 1fr;
      }
    }

    .service-link {
      color: inherit;
      text-decoration: none;
      outline-offset: 4px;
    }

    .service-date {
      transition: color 300ms ease;
    }

    .service:hover .service-date,
    .service:focus-within .service-date {
      color: var(--primary);
    }

    @media (prefers-reduced-motion: reduce) {
      .service,
      .service-date,
      .service-detail {
        transition: none;
      }
    }
  `,
})
export class ServiceList {
  protected readonly activities: readonly Activity[] = [
    {
      day: '7',
      weekday: 'Saturday',
      date: '03-07',
      title: 'Print a poster on the old press',
      room: 'Print room',
      time: '10:00 to 13:00',
      places: 4,
      detail:
        'Set your own line in wooden type and pull ten copies on the 1911 press. Ages ten and up; under-fourteens come with an adult.',
      bring: ['A sentence of up to forty letters', 'Clothes that can take ink'],
    },
    {
      day: '14',
      weekday: 'Saturday',
      date: '03-14',
      title: 'Opening of Slow Salt, with Ines Moura',
      room: 'Boiling house',
      time: '18:00 to 21:00',
      places: 62,
      detail:
        'Forty years of paper dried by the sea. The artist walks through the room at 18:30 and again at 20:00.',
      bring: ['Your booking, on paper or on your phone'],
    },
    {
      day: '19',
      weekday: 'Thursday',
      date: '03-19',
      title: 'Life drawing, no teacher',
      room: 'Upper studio',
      time: '19:00 to 21:00',
      places: 0,
      detail:
        'Two hours, one model, poses from two to thirty minutes. Nobody corrects anybody. Write to us to be told if a place comes free.',
      bring: ['Paper up to A2', 'Pencil or charcoal, no paint'],
    },
    {
      day: '28',
      weekday: 'Saturday',
      date: '03-28',
      title: 'Walk the salt pans with a biologist',
      room: 'Meet at the gate',
      time: '8:30 to 11:00',
      places: 11,
      detail:
        'Five flat kilometres along the pans while the waders are on their way north. It goes ahead in light rain.',
      bring: ['Boots', 'Binoculars, or borrow ours'],
    },
  ];
}
