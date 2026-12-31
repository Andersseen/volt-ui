import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  type TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  VoltButton,
  VoltCard,
  VoltDialogContent,
  VoltDialogDescription,
  VoltDialogOverlay,
  VoltDialogService,
  VoltDialogTitle,
  VoltError,
  VoltFormField,
  VoltInput,
  VoltLabel,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltSwitch,
  VoltToastService,
  type VoltDialogContext,
} from 'volt';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';

const REGIONS: Readonly<Record<string, PlainTranslationKey>> = {
  europe: 'landing.live.regionEurope',
  america: 'landing.live.regionAmerica',
  asia: 'landing.live.regionAsia',
};

/**
 * A settings form that works: a field that starts with an error to fix, a Select, a Dialog that asks
 * before deleting and a Toast when something is saved. It keeps nothing.
 */
@Component({
  selector: 'app-settings-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    VoltButton,
    VoltCard,
    VoltDialogContent,
    VoltDialogDescription,
    VoltDialogOverlay,
    VoltDialogTitle,
    VoltError,
    VoltFormField,
    VoltInput,
    VoltLabel,
    VoltSelect,
    VoltSelectContent,
    VoltSelectItem,
    VoltSwitch,
  ],
  host: { class: 'block min-w-0' },
  template: `
    <volt-card class="rounded-2xl p-6 shadow-xl shadow-black/5 sm:p-8">
      <form class="space-y-6" [formGroup]="form" novalidate (ngSubmit)="save()">
        <h3 class="text-lg font-semibold">{{ t('landing.hero.panelTitle') }}</h3>

        <volt-form-field>
          <volt-label>{{ t('landing.live.email') }}</volt-label>
          <volt-input type="email" autocomplete="off" formControlName="email" />
          @if (form.controls.email.invalid) {
            <volt-error>{{ t('landing.live.emailError') }}</volt-error>
          }
        </volt-form-field>

        <volt-form-field>
          <volt-label>{{ t('landing.live.region') }}</volt-label>
          <volt-select formControlName="region" [displayWith]="regionName">
            <volt-select-content>
              @for (region of regions; track region) {
                <volt-select-item [value]="region">{{ regionName(region) }}</volt-select-item>
              }
            </volt-select-content>
          </volt-select>
        </volt-form-field>

        <div class="flex items-center justify-between gap-4 rounded-md border border-border p-4">
          <span class="text-sm font-medium">{{ t('landing.live.notify') }}</span>
          <volt-switch formControlName="notify" [aria-label]="t('landing.live.notify')" />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          <volt-button type="submit">{{ t('landing.hero.save') }}</volt-button>
          <volt-button type="button" variant="ghost" (click)="remove()">{{
            t('landing.live.delete')
          }}</volt-button>
        </div>
      </form>
    </volt-card>

    <ng-template #confirm let-close="close">
      <div voltDialogOverlay></div>
      <div voltDialogContent class="w-[calc(100%-2rem)] max-w-sm">
        <h2 voltDialogTitle>{{ t('landing.live.deleteTitle') }}</h2>
        <p voltDialogDescription>{{ t('landing.live.deleteBody') }}</p>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          <volt-button data-cancel variant="outline" (click)="close(false)">{{
            t('landing.live.cancel')
          }}</volt-button>
          <volt-button variant="destructive" (click)="close(true)">{{
            t('landing.live.delete')
          }}</volt-button>
        </div>
      </div>
    </ng-template>
  `,
})
export class SettingsScreen {
  protected readonly t = injectAppI18n().t;
  private readonly toast = inject(VoltToastService);
  private readonly dialog = inject(VoltDialogService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly confirm = viewChild.required<TemplateRef<VoltDialogContext<boolean>>>('confirm');

  protected readonly regions = Object.keys(REGIONS);
  protected readonly form = new FormGroup({
    // Unfinished on purpose, and marked as touched below: the first thing to do here is fix it.
    email: new FormControl('ana@example', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\S+@\S+\.\S{2,}$/)],
    }),
    region: new FormControl('europe', { nonNullable: true }),
    notify: new FormControl(true, { nonNullable: true }),
  });

  protected readonly regionName = (value: unknown): string => {
    const key = REGIONS[String(value)];
    return key ? this.t(key) : '';
  };

  constructor() {
    this.form.controls.email.markAsTouched();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.host.nativeElement.querySelector<HTMLElement>('input[type="email"]')?.focus();
      return;
    }
    const { email, region } = this.form.getRawValue();
    this.toast.success(this.t('landing.live.saved'), {
      description: `${email} · ${this.regionName(region)}`,
    });
  }

  protected async remove(): Promise<void> {
    const confirmed = await this.dialog.open<boolean>(this.confirm(), {
      role: 'alertdialog',
      initialFocus: '[data-cancel] button',
      viewContainerRef: this.viewContainerRef,
    }).closed;
    if (confirmed) this.toast.show({ title: this.t('landing.live.deleted') });
  }
}
