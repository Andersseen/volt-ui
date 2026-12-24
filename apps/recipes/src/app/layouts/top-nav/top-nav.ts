import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LmnMenuIcon } from 'lumen-icons';
import {
  VoltAvatar,
  VoltAvatarFallback,
  VoltButton,
  VoltCard,
  VoltDropdownMenu,
  VoltDropdownMenuItem,
  VoltDropdownMenuLabel,
  VoltDropdownMenuSeparator,
  VoltDropdownMenuTrigger,
  VoltNavigationMenu,
  VoltNavigationMenuContent,
  VoltNavigationMenuItem,
  VoltNavigationMenuLink,
  VoltNavigationMenuList,
  VoltNavigationMenuTrigger,
} from 'volt';

// Sample content: the figures, names and dates in this file are invented.
// Replace them with your own before you publish.

interface Request {
  readonly subject: string;
  readonly customer: string;
  readonly waiting: string;
}

interface Figure {
  readonly title: string;
  readonly value: string;
  readonly note: string;
}

/**
 * Top navigation shell: a full-width header over a centred content column.
 *
 * The shape to reach for when the sections fit on one line. A sidebar buys room for
 * twenty destinations at the cost of a permanent column; a top bar gives the content the
 * whole width, and stops working the moment you have more sections than fit.
 *
 * `volt-navigation-menu` rather than a row of anchors: sections with children need a
 * trigger that opens on hover and on keyboard, closes on Escape, and tells assistive
 * technology what it expanded. That is a lot of behaviour to reimplement per app, and
 * getting it half right is worse than a plain link.
 *
 * The content column is capped and centred while the header is not. A header that stops
 * at the same width as the text looks like the page is floating.
 */
@Component({
  selector: 'app-top-nav-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltNavigationMenu,
    VoltNavigationMenuList,
    VoltNavigationMenuItem,
    VoltNavigationMenuTrigger,
    VoltNavigationMenuContent,
    VoltNavigationMenuLink,
    VoltDropdownMenuTrigger,
    VoltDropdownMenu,
    VoltDropdownMenuItem,
    VoltDropdownMenuLabel,
    VoltDropdownMenuSeparator,
    VoltAvatar,
    VoltAvatarFallback,
    VoltButton,
    VoltCard,
    LmnMenuIcon,
  ],
  template: `
    <div class="flex h-[640px] flex-col overflow-hidden bg-background">
      <!-- Full width, so it reads as the frame rather than as part of the content. -->
      <header class="shrink-0 border-b border-border">
        <div class="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <div class="flex items-center gap-2">
            <span
              class="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
            >
              A
            </span>
            <span class="text-sm font-semibold">Your app</span>
          </div>

          <volt-navigation-menu class="hidden md:block">
            <volt-navigation-menu-list>
              <volt-navigation-menu-item>
                <!-- The panel is passed as a template, not projected: the trigger hands it
                     to the overlay, which renders it outside this subtree. -->
                <volt-navigation-menu-trigger [content]="productPanel">
                  Product
                </volt-navigation-menu-trigger>
                <ng-template #productPanel>
                  <volt-navigation-menu-content class="w-[16rem]">
                    <div class="grid gap-1 p-1">
                      @for (link of productLinks; track link) {
                        <a voltNavigationMenuLink href="#">{{ link }}</a>
                      }
                    </div>
                  </volt-navigation-menu-content>
                </ng-template>
              </volt-navigation-menu-item>
              <volt-navigation-menu-item>
                <a voltNavigationMenuLink href="#">Customers</a>
              </volt-navigation-menu-item>
              <volt-navigation-menu-item>
                <a voltNavigationMenuLink href="#">Pricing</a>
              </volt-navigation-menu-item>
            </volt-navigation-menu-list>
          </volt-navigation-menu>

          <div class="ml-auto flex items-center gap-2">
            <volt-button variant="ghost" size="icon" class="md:hidden" aria-label="Open menu">
              <lmn-menu [size]="20" />
            </volt-button>

            <button
              [voltDropdownMenu]="accountMenu"
              class="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <volt-avatar class="h-8 w-8" aria-hidden="true">
                <volt-avatar-fallback class="text-xs">NH</volt-avatar-fallback>
              </volt-avatar>
              <span class="sr-only">Account menu</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Content: capped and centred, unlike the header above it. -->
      <main class="min-h-0 flex-1 overflow-auto bg-muted/20">
        <div class="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div>
            <h1 class="text-2xl font-bold tracking-tight">Overview</h1>
            <p class="mt-1 text-sm text-muted-foreground">
              Customer requests over the last seven days.
            </p>
          </div>

          <div class="grid gap-4 md:grid-cols-3">
            <!-- Two columns wide, because what it holds is worth twice the space of the panel
                 beside it. Unequal panels are how a grid says what matters. -->
            <volt-card class="p-5 md:col-span-2">
              <h2 class="font-medium tracking-tight">Waiting for a reply</h2>
              <ul class="mt-3 divide-y divide-border">
                @for (request of requests; track request.subject) {
                  <li class="flex items-baseline justify-between gap-4 py-3 text-sm last:pb-0">
                    <span class="min-w-0">
                      <span class="block font-medium">{{ request.subject }}</span>
                      <span class="text-muted-foreground">{{ request.customer }}</span>
                    </span>
                    <span class="shrink-0 text-xs text-muted-foreground">{{
                      request.waiting
                    }}</span>
                  </li>
                }
              </ul>
            </volt-card>

            <volt-card class="p-5">
              <h2 class="font-medium tracking-tight">On duty today</h2>
              <ul class="mt-3 space-y-3 text-sm">
                @for (person of onDuty; track person.name) {
                  <li class="flex items-center gap-3">
                    <volt-avatar class="h-8 w-8">
                      <volt-avatar-fallback class="text-xs">{{
                        person.initials
                      }}</volt-avatar-fallback>
                    </volt-avatar>
                    <span>
                      <span class="block font-medium">{{ person.name }}</span>
                      <span class="text-xs text-muted-foreground">{{ person.hours }}</span>
                    </span>
                  </li>
                }
              </ul>
            </volt-card>

            <!-- Three equal panels, for figures with no hierarchy between them. -->
            @for (figure of figures; track figure.title) {
              <volt-card class="p-5">
                <h2 class="text-sm text-muted-foreground">{{ figure.title }}</h2>
                <p class="mt-1 text-2xl font-semibold tabular-nums">{{ figure.value }}</p>
                <p class="mt-1 text-xs text-muted-foreground">{{ figure.note }}</p>
              </volt-card>
            }
          </div>
        </div>
      </main>
    </div>

    <ng-template #accountMenu>
      <volt-dropdown-menu>
        <volt-dropdown-menu-label>Noor Haddad</volt-dropdown-menu-label>
        <volt-dropdown-menu-separator />
        @for (item of accountItems; track item) {
          <volt-dropdown-menu-item>{{ item }}</volt-dropdown-menu-item>
        }
      </volt-dropdown-menu>
    </ng-template>
  `,
})
export class TopNavLayout {
  protected readonly productLinks: readonly string[] = [
    'Overview',
    'Integrations',
    'Changelog',
    'Roadmap',
  ];

  protected readonly accountItems: readonly string[] = ['Profile', 'Settings', 'Sign out'];

  protected readonly requests: readonly Request[] = [
    { subject: 'Change the billing address', customer: 'Lumen Studio', waiting: '4 h' },
    { subject: 'Export takes too long', customer: 'Harbor Coffee', waiting: '1 h' },
    { subject: 'Add a second administrator', customer: 'Nadir Books', waiting: '25 min' },
  ];

  protected readonly onDuty = [
    { name: 'Olena Koval', initials: 'OK', hours: '8:00 to 14:00' },
    { name: 'Iker Sanz', initials: 'IS', hours: '14:00 to 20:00' },
  ];

  protected readonly figures: readonly Figure[] = [
    { title: 'First reply', value: '38 min', note: 'Median, 12 min faster than last week' },
    { title: 'Solved', value: '146', note: 'Out of 153 requests' },
    { title: 'Rated good', value: '94%', note: 'From 88 answers' },
  ];
}
