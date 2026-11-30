import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  input,
  inject,
  untracked,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { injectVoltFormField, statusAttributes } from './form-field-state';

/**
 * Renders a native `<label>`. Inside `<volt-form-field>` it is wired to the field's control
 * automatically; elsewhere pass `htmlFor`. `class` is applied to the `<label>`. (Quartz entry; same
 * contract as the ng-primitives one.)
 */
@Component({
  selector: 'volt-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // On the host: the click on the inner label bubbles here before its default action runs.
    '(click)': 'onClick($event)',
  },
  imports: [NgTemplateOutlet],
  template: `
    @if (formField) {
      <label
        [id]="labelId"
        [attr.for]="formField.formControl()"
        [class]="classes()"
        [attr.data-invalid]="status()['data-invalid']"
        [attr.data-valid]="status()['data-valid']"
        [attr.data-touched]="status()['data-touched']"
        [attr.data-pristine]="status()['data-pristine']"
        [attr.data-dirty]="status()['data-dirty']"
        [attr.data-pending]="status()['data-pending']"
        [attr.data-disabled]="status()['data-disabled']"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </label>
    } @else {
      <label [class]="classes()" [attr.for]="htmlFor() || null">
        <ng-container [ngTemplateOutlet]="content" />
      </label>
    }
    <ng-template #content><ng-content /></ng-template>
  `,
})
export class VoltLabel {
  protected readonly formField = injectVoltFormField();
  private readonly document = inject(DOCUMENT);

  readonly error = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly htmlFor = input<string>('');
  readonly class = input<string>('');

  protected readonly labelId = injectVoltId('volt-label');
  protected readonly status = computed(() => statusAttributes(this.formField?.status() ?? null));

  protected readonly classes = computed(() =>
    cn(
      'text-sm font-medium text-foreground leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
      this.error() && 'text-error',
      this.class()
    )
  );

  constructor() {
    forwardClassFromHost();
    const field = this.formField;
    if (field) {
      effect(() => untracked(() => field.addLabel(this.labelId)));
      inject(DestroyRef).onDestroy(() => field.removeLabel(this.labelId));
    }
  }

  /**
   * A native label only forwards clicks to native inputs. As in the ng-primitives backend, the
   * label focuses its control — and toggles a checkbox, radio or switch — whatever element it is.
   */
  protected onClick(event: MouseEvent): void {
    if (!this.formField) return;
    event.preventDefault();
    const id = this.formField?.formControl();
    const target = id ? this.document.getElementById(id) : null;
    if (!target) return;
    const disabled = target.getAttribute('disabled');
    if (disabled === '' || disabled === 'true' || target.getAttribute('aria-disabled') === 'true')
      return;
    const role = target.getAttribute('role');
    if (
      (target instanceof HTMLInputElement &&
        (target.type === 'radio' || target.type === 'checkbox')) ||
      role === 'radio' ||
      role === 'checkbox' ||
      role === 'switch'
    ) {
      target.click();
    }
    target.focus({ preventScroll: true });
  }
}
