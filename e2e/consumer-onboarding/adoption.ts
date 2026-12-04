import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  VoltCheckbox,
  VoltCombobox,
  VoltDialogContent,
  VoltDialogDescription,
  VoltDialogOverlay,
  VoltDialogRoot,
  VoltDialogTitle,
  VoltError,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
  VoltNativeButton,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltToastService,
  applyVoltTheme,
} from '@voltui/components';

/**
 * The first screen a new consumer is likely to build, with only what the documentation says to
 * import: a native button, a form field, input, checkbox, select, combobox, a confirmation dialog,
 * a toast and the theme. scripts/check-consumer.mjs compiles it from the packed tarballs in package
 * and CLI-copy mode, with both headless backends.
 */
@Component({
  selector: 'app-adoption-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    VoltCheckbox,
    VoltCombobox,
    VoltDialogContent,
    VoltDialogDescription,
    VoltDialogOverlay,
    VoltDialogRoot,
    VoltDialogTitle,
    VoltError,
    VoltFormField,
    VoltHint,
    VoltInput,
    VoltLabel,
    VoltNativeButton,
    VoltSelect,
    VoltSelectContent,
    VoltSelectItem,
  ],
  template: `
    <form class="max-w-sm space-y-4" [formGroup]="form" (ngSubmit)="review()">
      <volt-form-field>
        <volt-label>Work email</volt-label>
        <volt-input formControlName="email" type="email" />
        <volt-hint>Used to sign in.</volt-hint>
        @if (submitted() && form.controls.email.invalid) {
          <volt-error>Enter a valid work email.</volt-error>
        }
      </volt-form-field>

      <volt-select placeholder="Choose a plan" aria-label="Plan" formControlName="plan">
        <volt-select-content>
          <volt-select-item value="free">Free</volt-select-item>
          <volt-select-item value="team">Team</volt-select-item>
        </volt-select-content>
      </volt-select>

      <volt-combobox label="City" [items]="cities" formControlName="city">
        <ng-template let-item>{{ item }}</ng-template>
      </volt-combobox>

      <div class="flex items-center gap-2">
        <volt-checkbox id="adoption-terms" formControlName="terms" />
        <volt-label htmlFor="adoption-terms">I accept the terms</volt-label>
      </div>

      <button voltButton type="submit">Create account</button>
      <button voltButton variant="outline" type="button" (click)="toggleDark()">
        Toggle dark theme
      </button>
      @if (problem()) {
        <p role="status">{{ problem() }}</p>
      }
    </form>

    <ng-template voltDialogRoot [(open)]="confirming" let-close="close">
      <div voltDialogOverlay></div>
      <div voltDialogContent>
        <h2 voltDialogTitle>Confirm sign-up</h2>
        <p voltDialogDescription>An account will be created for {{ form.controls.email.value }}.</p>
        <button voltButton variant="outline" type="button" (click)="close()">Back</button>
        <button voltButton type="button" (click)="create(); close()">Confirm</button>
      </div>
    </ng-template>
  `,
})
export class AdoptionForm {
  private readonly toast = inject(VoltToastService);
  private dark = false;

  readonly cities = ['Berlin', 'Bilbao', 'Kyiv', 'Lisbon', 'Madrid'];
  readonly submitted = signal(false);
  readonly confirming = signal(false);
  readonly problem = signal('');
  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    plan: new FormControl<string | undefined>(undefined, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    city: new FormControl<string | null>(null, [Validators.required]),
    terms: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
  });

  review(): void {
    this.submitted.set(true);
    // Volt shows a control as invalid once it is touched, as Angular's own forms do.
    this.form.markAllAsTouched();
    this.problem.set(this.form.invalid ? 'Complete every field before continuing.' : '');
    if (this.form.valid) this.confirming.set(true);
  }

  create(): void {
    const { plan, city } = this.form.getRawValue();
    this.toast.success(`Account created: ${plan}, ${city}`);
  }

  toggleDark(): void {
    this.dark = !this.dark;
    applyVoltTheme({ dark: this.dark });
  }
}
