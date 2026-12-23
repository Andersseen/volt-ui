import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltButton,
  VoltCheckbox,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
  VoltNativeButton,
  VoltSeparator,
} from 'volt';

/**
 * A whole sign-in page without a brand: a header, single sign-on first, then email and password, and
 * a footer with the links people look for when they cannot get in. For a branded card to put on an
 * existing page, use the login block.
 *
 * `volt-form-field` generates the ids and ties each label, control and hint together. Bind `[id]`
 * rather than writing a static `id` on a Volt control: a static one also lands on the host element,
 * and a label cannot point there.
 *
 * To adapt it, put your mark in the header and keep only the providers you support.
 */
@Component({
  selector: 'app-login-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltFormField,
    VoltLabel,
    VoltInput,
    VoltHint,
    VoltCheckbox,
    VoltButton,
    VoltNativeButton,
    VoltSeparator,
  ],
  template: `
    <div class="flex min-h-[720px] flex-col bg-background">
      <header
        class="flex items-center justify-between gap-4 border-b border-border px-4 py-3 md:px-6"
      >
        <span class="font-semibold tracking-tight">Your app</span>
        <a voltButton variant="outline" size="sm" href="#">Create account</a>
      </header>

      <main class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
        <h1 class="text-2xl font-bold tracking-tight">Sign in to Your app</h1>

        <div class="mt-6 grid gap-2">
          <volt-button size="lg" class="w-full">Continue with single sign-on</volt-button>
          <div class="grid gap-2 sm:grid-cols-2">
            @for (provider of providers; track provider) {
              <volt-button variant="outline" class="w-full">{{ provider }}</volt-button>
            }
          </div>
        </div>

        <!-- Sized by the wrappers, because volt-separator always takes the full width it is given. -->
        <div class="my-6 flex items-center gap-3">
          <span class="min-w-0 flex-1"><volt-separator /></span>
          <span class="shrink-0 text-sm text-muted-foreground">or use your password</span>
          <span class="min-w-0 flex-1"><volt-separator /></span>
        </div>

        <form class="space-y-5" (submit)="$event.preventDefault()">
          <volt-form-field>
            <volt-label>Email</volt-label>
            <volt-input type="email" autocomplete="email" placeholder="you@company.com" />
          </volt-form-field>

          <volt-form-field>
            <div class="flex items-baseline justify-between gap-4">
              <volt-label>Password</volt-label>
              <a href="#" class="text-xs text-primary underline-offset-4 hover:underline">
                Forgot password?
              </a>
            </div>
            <volt-input type="password" autocomplete="current-password" />
            <volt-hint>At least 8 characters.</volt-hint>
          </volt-form-field>

          <div class="flex items-center gap-2">
            <volt-checkbox [id]="'login-remember'" />
            <label for="login-remember" class="cursor-pointer text-sm">Keep me signed in</label>
          </div>

          <volt-button type="submit" variant="outline" size="lg" class="w-full"
            >Sign in</volt-button
          >
        </form>
      </main>

      <footer
        class="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-border px-4 py-4 text-sm text-muted-foreground"
      >
        @for (link of help; track link) {
          <a href="#" class="underline-offset-4 hover:text-foreground hover:underline">{{
            link
          }}</a>
        }
      </footer>
    </div>
  `,
})
export class LoginLayout {
  protected readonly providers = ['Google', 'Microsoft'];
  protected readonly help = ['I cannot sign in', 'Status', 'Privacy'];
}
