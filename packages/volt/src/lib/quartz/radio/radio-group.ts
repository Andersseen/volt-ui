import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { RadioGroupDirective } from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { forwardDescribedBy } from '../../host-forwarding';
import { focusRadioFromGroup } from '../../radio-group-focus';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';
import { injectVoltId } from '../../volt-ids';

/*
 * Quartz Headless backend for `volt-radio-group`; same public contract as the ng-primitives one.
 * Volt owns `value` (a static value is the initial selection, `[(value)]` and Forms keep it in
 * sync). It is written into the directive silently, and only `valueChangeCommitted` — user
 * selections — flows back to the model and to `onChange`.
 */
@Component({
  selector: 'volt-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltRadioGroup),
      multi: true,
    },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() || generatedId',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '[attr.aria-invalid]': 'formControlState.invalid() ? "true" : null',
    '[class.flex-col]': 'orientation() === "vertical"',
    '[class.flex-row]': 'orientation() === "horizontal"',
    '(focusout)': 'onFocusOut($event)',
    '[attr.tabindex]': 'formControl.field ? -1 : null',
    '(focus)': 'focusRadio($event)',
    '[attr.aria-labelledby]': 'formControl.labelledBy()',
    // The field's descriptions (rendered on the server too); null outside a field, where
    // `forwardDescribedBy` writes the consumer's own after this binding has settled.
    '[attr.aria-describedby]': 'formControl.describedBy()',
    '[attr.data-invalid]': "statusHooks()['data-invalid']",
    '[attr.data-valid]': "statusHooks()['data-valid']",
    '[attr.data-touched]': "statusHooks()['data-touched']",
    '[attr.data-pristine]': "statusHooks()['data-pristine']",
    '[attr.data-dirty]': "statusHooks()['data-dirty']",
    '[attr.data-pending]': "statusHooks()['data-pending']",
  },
  hostDirectives: [
    {
      directive: RadioGroupDirective,
      inputs: ['disabled', 'orientation', 'compareWith'],
    },
  ],
  template: ` <ng-content /> `,
})
export class VoltRadioGroup implements ControlValueAccessor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('flex gap-stack', this.class()));

  private readonly group = inject(RadioGroupDirective, { self: true });
  /** ng-primitives gives every group an id; this one is counted per application, so SSR and the browser agree. */
  protected readonly generatedId = injectVoltId('volt-radio-group');
  protected readonly formControlState = injectFormControlState();

  readonly id = input<string>();
  readonly orientation = input<'horizontal' | 'vertical'>('vertical');
  /** The selected value. A static `value` is the initial selection; `[(value)]` keeps it in sync. */
  readonly value = model<string | null>(null);
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly compareWith = input<(a: string | null, b: string | null) => boolean>(Object.is);
  /**
   * Ids of elements that describe the control, applied to the group. Inside a `volt-form-field` they are
   * added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });

  protected readonly formControl = injectVoltFormControl(() => this.id() || this.generatedId);
  protected readonly statusHooks = computed(() => statusAttributes(this.formControl.status()));
  protected readonly focusRadio = focusRadioFromGroup;

  private readonly controlDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  private onChange: (value: string | null) => void = () => {};
  protected onTouched: () => void = () => {};

  /** Touched means focus left the whole group, not that it moved between the group's items. */
  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  constructor() {
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.host.nativeElement,
      () => this.formControl.field
    );
    effect(() => {
      const next = this.value();
      untracked(() => {
        if (this.group.value() !== next) this.group.value.set(next);
      });
    });
    effect(() => this.group.setFormDisabled(this.controlDisabled()));

    this.group.valueChangeCommitted.subscribe((value: string) => {
      this.value.set(value);
      this.onChange(value);
    });
  }

  /** Whether `item` is the selected one, under the group's `compareWith`. */
  isSelected(item: string): boolean {
    const value = this.value();
    return value !== null && this.compareWith()(value, item);
  }

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
    this.formControlState.rebind();
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.controlDisabled.set(isDisabled);
  }
}
