import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { LmnCheckIcon } from 'lumen-icons';
import { VoltButton, VoltError, VoltFormField, VoltInput, VoltLabel } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

/** Deliberately loose: the server is the one that decides; this only catches typos. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A hero for something with a date: the day set large, where it is, and an email field for whoever
 * wants to be told.
 *
 * The form validates on submit, never while someone is typing. After a valid address the form gives
 * way to a confirmation inside a `role="status"` region that exists from the first render, so screen
 * readers announce it, and focus moves there because the button that had it is gone.
 *
 * To adapt it, change the date in the template (the `datetime` too) and send the address to your
 * own list from `join`.
 */
@Component({
  selector: 'app-hero-waitlist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltButton, VoltError, VoltFormField, VoltInput, VoltLabel, LmnCheckIcon],
  template: `
    <section class="@container bg-background px-4 py-16 @3xl:px-6 @3xl:py-24">
      <div class="mx-auto grid max-w-6xl gap-10 @3xl:grid-cols-[auto_1fr] @3xl:gap-16 @5xl:gap-24">
        <p class="border-b border-border pb-8 @3xl:border-b-0 @3xl:border-r @3xl:pb-0 @3xl:pr-16">
          <time datetime="03-14" class="flex items-end gap-4 @3xl:block">
            <span
              class="block text-[8rem] font-bold leading-[0.8] tracking-tighter tabular-nums @3xl:text-[14rem]"
              >14</span
            >
            <span class="block text-3xl font-semibold tracking-tight @3xl:mt-8 @3xl:text-5xl"
              >March</span
            >
          </time>
        </p>

        <div class="max-w-xl self-end">
          <h1 class="text-balance text-4xl font-bold tracking-tight @2xl:text-5xl">
            Slow Salt: forty years of drying paper by the sea
          </h1>
          <dl class="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            @for (fact of facts; track fact.label) {
              <dt class="text-muted-foreground">{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            }
          </dl>

          <div role="status" class="mt-10">
            @if (joined()) {
              <div #confirm tabindex="-1" class="confirm flex items-start gap-3 outline-none">
                <lmn-check [size]="20" class="mt-0.5 shrink-0 text-success" />
                <p>
                  <span class="font-medium">We will let you know.</span>
                  <span class="text-muted-foreground">
                    One email to {{ email() }} on 7 March, when booking opens.</span
                  >
                </p>
              </div>
            }
          </div>

          @if (!joined()) {
            <form novalidate (submit)="join($event)">
              <volt-form-field>
                <volt-label>Email me when booking opens</volt-label>
                <div class="flex flex-col gap-2 @md:flex-row">
                  <volt-input
                    type="email"
                    autocomplete="email"
                    placeholder="you@example.com"
                    class="flex-1"
                    [state]="error() ? 'error' : 'default'"
                    [value]="email()"
                    (valueChange)="edit($event)"
                  />
                  <volt-button type="submit" class="shrink-0">Tell me</volt-button>
                </div>
                @if (error()) {
                  <volt-error>Enter an address like name&#64;example.com.</volt-error>
                }
              </volt-form-field>
            </form>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    @media (prefers-reduced-motion: no-preference) {
      .confirm {
        animation: rise 400ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
      }
    }

    @keyframes rise {
      from {
        opacity: 0;
        translate: 0 0.5rem;
      }
    }
  `,
})
export class HeroWaitlist {
  private readonly injector = inject(Injector);
  private readonly confirm = viewChild<ElementRef<HTMLElement>>('confirm');

  protected readonly facts = [
    { label: 'Where', value: 'The boiling house, Saltworks' },
    { label: 'Opening', value: '18:00, with the artist, Ines Moura' },
    { label: 'Until', value: '30 May, closed on Mondays' },
  ];

  protected readonly email = signal('');
  protected readonly error = signal(false);
  protected readonly joined = signal(false);

  protected edit(value: string): void {
    this.email.set(value);
    // Clear the message as soon as the address becomes valid, but never raise it while typing.
    if (this.error() && EMAIL.test(value.trim())) this.error.set(false);
  }

  protected join(event: Event): void {
    event.preventDefault();
    const email = this.email().trim();
    if (!EMAIL.test(email)) {
      this.error.set(true);
      return;
    }
    this.email.set(email);
    this.joined.set(true);
    afterNextRender(() => this.confirm()?.nativeElement.focus(), { injector: this.injector });
  }
}
