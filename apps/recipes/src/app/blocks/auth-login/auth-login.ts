import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LmnZapIcon } from 'lumen-icons';
import {
  VoltButton,
  VoltCard,
  VoltCheckbox,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
} from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

/**
 * A branded sign-in card to put on a page you already have. For a whole sign-in page without a brand,
 * with single sign-on, use the login layout instead.
 *
 * The brand panel appears once the card has room for two columns; below that the mark moves above
 * the form. `volt-form-field` generates the ids and ties each label, control and hint together.
 *
 * To adapt it, change the mark, the panel's text and what `submit` does.
 */
@Component({
  selector: 'app-auth-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltFormField,
    VoltLabel,
    VoltInput,
    VoltHint,
    VoltCheckbox,
    VoltButton,
    VoltCard,
    LmnZapIcon,
  ],
  template: `
    <section class="@container bg-muted/40 px-4 py-12 @2xl:px-6 @2xl:py-16">
      <volt-card class="mx-auto max-w-md overflow-hidden p-0 @4xl:max-w-4xl">
        <div class="grid @4xl:grid-cols-[0.85fr_1fr]">
          <div class="brand hidden p-10 @4xl:flex @4xl:flex-col">
            <div class="flex items-center gap-2">
              <lmn-zap [size]="20" />
              <span class="text-lg font-semibold tracking-tight">Harbor Roasters</span>
            </div>
            <p class="mt-auto text-balance text-3xl font-semibold leading-tight tracking-tight">
              Your next bag leaves on Tuesday.
            </p>
            <p class="mt-3 text-sm leading-6">
              Change the coffee, the grind or the address until Monday at noon.
            </p>
          </div>

          <div class="p-6 @md:p-10">
            <div class="mb-6 flex items-center gap-2 @4xl:hidden">
              <lmn-zap [size]="20" class="text-primary" />
              <span class="font-semibold tracking-tight">Harbor Roasters</span>
            </div>

            <h2 class="text-2xl font-bold tracking-tight">Sign in</h2>

            <form class="mt-6 space-y-5" (submit)="$event.preventDefault()">
              <volt-form-field>
                <volt-label>Email</volt-label>
                <volt-input type="email" autocomplete="email" placeholder="you@example.com" />
              </volt-form-field>

              <volt-form-field>
                <div class="flex items-baseline justify-between gap-4">
                  <volt-label>Password</volt-label>
                  <a href="#" class="text-xs text-primary underline-offset-4 hover:underline">
                    Forgot?
                  </a>
                </div>
                <volt-input type="password" autocomplete="current-password" />
                <volt-hint>At least 8 characters.</volt-hint>
              </volt-form-field>

              <div class="flex items-center gap-2">
                <volt-checkbox [id]="'auth-login-remember'" />
                <label for="auth-login-remember" class="cursor-pointer text-sm">
                  Keep me signed in
                </label>
              </div>

              <volt-button type="submit" size="lg" class="w-full">Sign in</volt-button>
            </form>

            <p class="mt-6 text-sm text-muted-foreground">
              No account yet?
              <a href="#" class="font-medium text-primary underline-offset-4 hover:underline">
                Start a subscription
              </a>
            </p>
          </div>
        </div>
      </volt-card>
    </section>
  `,
  styles: `
    .brand {
      background: var(--primary);
      color: var(--primary-foreground);
    }
  `,
})
export class AuthLogin {}
