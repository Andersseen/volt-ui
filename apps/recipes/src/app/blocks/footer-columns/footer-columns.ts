import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  VoltAccordion,
  VoltAccordionContent,
  VoltAccordionItem,
  VoltAccordionTrigger,
  VoltButton,
  VoltInput,
  VoltNativeButton,
  VoltSeparator,
} from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

interface Column {
  readonly title: string;
  readonly links: readonly string[];
}

/**
 * A shop footer: a newsletter field, what delivery costs, four columns of links and the legal row. For
 * a documentation footer with a version and a status line, use the sitemap footer.
 *
 * In a narrow footer the columns become an accordion. Both versions are in the page and the container
 * query shows one of them, so the server renders the same HTML at every width.
 *
 * To adapt it, fill `columns` and `delivery`, and send the address to your list from `subscribe`.
 */
@Component({
  selector: 'app-footer-columns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltAccordion,
    VoltAccordionContent,
    VoltAccordionItem,
    VoltAccordionTrigger,
    VoltButton,
    VoltInput,
    VoltNativeButton,
    VoltSeparator,
  ],
  template: `
    <footer class="@container border-t border-border bg-muted/30">
      <div class="mx-auto max-w-6xl px-4 py-14 @3xl:px-6">
        <div class="grid gap-10 @3xl:grid-cols-2 @3xl:gap-16">
          <div>
            <p class="text-2xl font-semibold tracking-tight">Harbor Roasters</p>
            <form class="mt-5 max-w-md" (submit)="subscribe($event)">
              <label class="text-sm" for="shop-footer-email">
                Hear about each roast on Friday
              </label>
              <div class="mt-2 flex gap-2">
                <div class="flex-1">
                  <volt-input
                    [id]="'shop-footer-email'"
                    type="email"
                    autocomplete="email"
                    placeholder="you@example.com"
                  />
                </div>
                <volt-button type="submit" class="shrink-0">Subscribe</volt-button>
              </div>
              <p class="mt-2 min-h-5 text-sm text-muted-foreground" role="status">
                @if (subscribed()) {
                  Check your inbox to confirm the address.
                }
              </p>
            </form>
          </div>

          <dl class="divide-y divide-border self-start text-sm">
            @for (option of delivery; track option.where) {
              <div class="flex justify-between gap-4 py-2.5">
                <dt>{{ option.where }}</dt>
                <dd class="text-right text-muted-foreground">{{ option.terms }}</dd>
              </div>
            }
          </dl>
        </div>

        <volt-separator class="my-10" />

        <div>
          <!-- Narrow: one accordion. -->
          <volt-accordion type="single" collapsible class="@3xl:hidden">
            @for (column of columns; track column.title) {
              <volt-accordion-item [value]="column.title">
                <volt-accordion-trigger>{{ column.title }}</volt-accordion-trigger>
                <volt-accordion-content>
                  <ul class="grid gap-3 pb-2">
                    @for (link of column.links; track link) {
                      <li>
                        <a href="#" class="text-sm text-muted-foreground hover:text-foreground">{{
                          link
                        }}</a>
                      </li>
                    }
                  </ul>
                </volt-accordion-content>
              </volt-accordion-item>
            }
          </volt-accordion>

          <!-- Wide: four columns. -->
          <div class="hidden grid-cols-4 gap-6 @3xl:grid">
            @for (column of columns; track column.title) {
              <nav [attr.aria-label]="column.title">
                <h3 class="text-sm font-semibold">{{ column.title }}</h3>
                <ul class="mt-4 grid gap-3">
                  @for (link of column.links; track link) {
                    <li>
                      <a href="#" class="text-sm text-muted-foreground hover:text-foreground">{{
                        link
                      }}</a>
                    </li>
                  }
                </ul>
              </nav>
            }
          </div>
        </div>

        <volt-separator class="my-8" />

        <div
          class="flex flex-col gap-4 text-sm text-muted-foreground @2xl:flex-row @2xl:items-center @2xl:justify-between"
        >
          <p>© {{ year }} Harbor Roasters, East Quay 4. Open on Saturdays.</p>
          <div class="flex items-center gap-1">
            <a href="#" voltButton variant="ghost" size="sm" class="font-normal">Privacy</a>
            <a href="#" voltButton variant="ghost" size="sm" class="font-normal">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  `,
})
export class FooterColumns {
  protected readonly year = new Date().getFullYear();

  protected readonly subscribed = signal(false);

  protected readonly delivery = [
    { where: 'Letterbox, mainland', terms: 'Free, two days' },
    { where: 'Islands', terms: '$4, four days' },
    { where: 'Collect on Saturday', terms: 'Free, 10:00 to 14:00' },
  ];

  protected readonly columns: readonly Column[] = [
    { title: 'Shop', links: ['This month', 'Single origin', 'Blends', 'Decaf', 'Equipment'] },
    {
      title: 'Subscriptions',
      links: ['How it works', 'Skip or pause', 'Gift a bag', 'Offices', 'Prices'],
    },
    { title: 'Help', links: ['Delivery', 'Returns', 'Grind guide', 'Your account', 'Contact'] },
    { title: 'Roastery', links: ['Visit us', 'Our growers', 'Cafés', 'Jobs', 'Journal'] },
  ];

  protected subscribe(event: Event): void {
    event.preventDefault();
    this.subscribed.set(true);
  }
}
