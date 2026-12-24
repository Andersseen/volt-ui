import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import {
  VoltButton,
  VoltCheckbox,
  VoltError,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
  VoltNativeButton,
} from 'volt';

/**
 * A whole registration page in two steps: your account, then your team. For a single card with
 * everything in one step, use the sign-up block.
 *
 * The step list says which one is current with `aria-current`, and moving between steps puts focus on
 * the new step's heading, because the button that had it is gone. What was typed stays when going
 * back.
 *
 * Errors sit in the same `volt-form-field` as their control and are announced when they appear. To
 * have the control marked `aria-invalid` too, bind `[formControl]` in place of the signals.
 */
@Component({
  selector: 'app-sign-up-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltFormField,
    VoltLabel,
    VoltInput,
    VoltHint,
    VoltError,
    VoltCheckbox,
    VoltButton,
    VoltNativeButton,
  ],
  template: `
    <div class="flex min-h-[760px] flex-col bg-background">
      <header
        class="flex items-center justify-between gap-4 border-b border-border px-4 py-3 md:px-6"
      >
        <span class="font-semibold tracking-tight">Your app</span>
        <a voltButton variant="outline" size="sm" href="#">Sign in</a>
      </header>

      <main class="mx-auto w-full max-w-lg flex-1 px-4 py-10 md:py-14">
        <ol class="grid grid-cols-2 gap-3 text-sm" aria-label="Steps">
          @for (name of steps; track name; let i = $index) {
            <li
              class="border-t-2 pt-2"
              [class]="
                i <= step() ? 'border-primary font-medium' : 'border-border text-muted-foreground'
              "
              [attr.aria-current]="i === step() ? 'step' : null"
            >
              {{ i + 1 }}. {{ name }}
            </li>
          }
        </ol>

        <h1 #heading tabindex="-1" class="mt-8 text-2xl font-bold tracking-tight outline-none">
          {{ step() === 0 ? 'Create your account' : 'Set up your team' }}
        </h1>

        @if (step() === 0) {
          <form class="mt-6 space-y-5" (submit)="toTeam($event)">
            <div class="grid gap-5 sm:grid-cols-2">
              <volt-form-field>
                <volt-label>First name</volt-label>
                <volt-input autocomplete="given-name" [(value)]="firstName" />
              </volt-form-field>
              <volt-form-field>
                <volt-label>Last name</volt-label>
                <volt-input autocomplete="family-name" [(value)]="lastName" />
              </volt-form-field>
            </div>

            <volt-form-field>
              <volt-label>Work email</volt-label>
              <volt-input
                type="email"
                autocomplete="email"
                [(value)]="email"
                placeholder="you@company.com"
              />
              @if (emailInvalid()) {
                <volt-error>Enter a valid email address.</volt-error>
              } @else {
                <volt-hint>We send one confirmation, nothing else.</volt-hint>
              }
            </volt-form-field>

            <volt-form-field>
              <volt-label>Password</volt-label>
              <volt-input type="password" autocomplete="new-password" [(value)]="password" />
              @if (passwordTooShort()) {
                <volt-error>Use at least 8 characters.</volt-error>
              } @else {
                <volt-hint>At least 8 characters, including a number.</volt-hint>
              }
            </volt-form-field>

            <div class="flex items-start gap-2.5 text-sm leading-relaxed">
              <volt-checkbox class="mt-0.5" [id]="'signup-terms'" [(checked)]="acceptedTerms" />
              <label for="signup-terms" class="cursor-pointer">
                I agree to the
                <a href="#" class="text-primary underline underline-offset-4">terms</a>
                and the
                <a href="#" class="text-primary underline underline-offset-4"> privacy policy </a>.
              </label>
            </div>

            <volt-button type="submit" size="lg" class="w-full" [disabled]="!acceptedTerms()">
              Create account
            </volt-button>
          </form>
        } @else {
          <form class="mt-6 space-y-5" (submit)="$event.preventDefault()">
            <volt-form-field>
              <volt-label>Team name</volt-label>
              <volt-input autocomplete="organization" [(value)]="team" />
              <volt-hint>Everyone you invite will see it.</volt-hint>
            </volt-form-field>

            <volt-form-field>
              <volt-label>Invite people</volt-label>
              <volt-input placeholder="ana@example.com, luis@example.com" [(value)]="invites" />
              <volt-hint>Separate addresses with commas, or leave it for later.</volt-hint>
            </volt-form-field>

            <div class="flex flex-wrap justify-between gap-3">
              <volt-button type="button" variant="outline" (click)="go(0)">Back</volt-button>
              <volt-button type="submit" [disabled]="!team().trim()">Create team</volt-button>
            </div>
          </form>
        }
      </main>
    </div>
  `,
})
export class SignUpLayout {
  private readonly injector = inject(Injector);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly steps = ['Your account', 'Your team'];
  protected readonly step = signal(0);
  protected readonly team = signal('');
  protected readonly invites = signal('');

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly acceptedTerms = signal(false);

  /** Set by the first submit, after which empty fields count as wrong too. */
  private readonly submitted = signal(false);

  protected readonly emailInvalid = computed(() => {
    const value = this.email();
    return (this.submitted() || value.length > 0) && !value.includes('@');
  });

  protected readonly passwordTooShort = computed(() => {
    const value = this.password();
    return (this.submitted() || value.length > 0) && value.length < 8;
  });

  protected toTeam(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    if (this.emailInvalid() || this.passwordTooShort()) return;
    // Create the account here, and move on once your server has answered.
    this.go(1);
  }

  protected go(step: number): void {
    this.step.set(step);
    afterNextRender(() => this.heading().nativeElement.focus(), { injector: this.injector });
  }
}
