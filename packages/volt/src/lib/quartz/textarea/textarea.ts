import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
  ElementRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { VoltAriaInvalid } from '../../aria-invalid';
import { injectFormControlState } from '../../form-control-state';
import {
  forwardAttributesFromHost,
  forwardClassFromHost,
  forwardDescribedBy,
} from '../../host-forwarding';
import { injectVoltId } from '../../volt-ids';
import { textareaVariants, type TextareaVariants } from '../../components/textarea/variants';
import { injectVoltFormControl } from '../form-field/form-field-state';
import { cn } from '../../utils';

/**
 * Quartz-entry `volt-textarea`: same contract as the ng-primitives one. Quartz Headless 0.16 has no
 * textarea primitive and a native `<textarea>` needs none; its form-field wiring (label, hint and
 * error relationships, Forms status hooks) is the Quartz entry's `volt-form-field` registry.
 *
 * Multi-line text input bound with `[(value)]`, `formControl` or `ngModel`.
 *
 * `class`, `id`, `aria-label` and `aria-describedby` belong to the native `<textarea>`: they are
 * applied there and removed from the host.
 */
@Component({
  selector: 'volt-textarea',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltAriaInvalid],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltTextarea),
      multi: true,
    },
  ],
  template: `
    <textarea
      #control
      [id]="controlId()"
      [attr.aria-labelledby]="formControl.labelledBy()"
      [attr.aria-describedby]="formControl.describedBy()"
      [attr.data-invalid]="formControl.status().invalid ? '' : null"
      [attr.data-valid]="formControl.status().valid ? '' : null"
      [attr.data-touched]="formControl.status().touched ? '' : null"
      [attr.data-pristine]="formControl.status().pristine ? '' : null"
      [attr.data-dirty]="formControl.status().dirty ? '' : null"
      [attr.data-pending]="formControl.status().pending ? '' : null"
      [attr.data-disabled]="isDisabled() || formControl.status().disabled ? '' : null"
      [name]="name()"
      [placeholder]="placeholder()"
      [readonly]="readonly()"
      [required]="required()"
      [disabled]="isDisabled()"
      [class]="classes()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [voltAriaInvalid]="invalid()"
      [style.resize]="resize()"
      [attr.rows]="rows()"
      [value]="value()"
      (input)="onInput($event)"
      (blur)="onTouched()"
    ></textarea>
  `,
})
export class VoltTextarea implements ControlValueAccessor {
  protected readonly formControlState = injectFormControlState();

  readonly id = input('');
  readonly name = input('');
  readonly placeholder = input('');
  readonly variant = input<TextareaVariants['variant']>('default');
  readonly size = input<TextareaVariants['size']>('md');
  readonly state = input<TextareaVariants['state']>('default');
  readonly resize = input<'none' | 'vertical' | 'horizontal' | 'both'>('vertical');
  readonly rows = input<number, unknown>(3, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly value = model('');
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /**
   * Ids of elements that describe the control, applied to the native element. Inside a
   * `volt-form-field` they are added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  private readonly control = viewChild.required<ElementRef<HTMLElement>>('control');
  /** Classes for the native `<textarea>`, merged over the variants with `cn()`. */
  readonly class = input<string>('');

  /** A generated id keeps `<volt-label>` / FormField associations working without one. */
  private readonly generatedId = injectVoltId('volt-textarea');
  protected readonly controlId = computed(() => this.id() || this.generatedId);
  /** Registration with the surrounding `volt-form-field`: labels, descriptions, Forms status. */
  protected readonly formControl = injectVoltFormControl(() => this.controlId());

  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  protected readonly classes = computed(() =>
    cn(
      textareaVariants({
        variant: this.variant(),
        size: this.size(),
        state: this.state(),
      }),
      this.class()
    )
  );

  constructor() {
    forwardClassFromHost();
    forwardAttributesFromHost('id', 'aria-label');
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => this.formControl.field
    );
  }

  /** Not a `computed`: Forms' touched/invalid flags are not signals. */
  protected invalid(): boolean {
    return this.state() === 'error' || this.formControlState.invalid();
  }

  protected onInput(event: Event): void {
    const nextValue = (event.target as HTMLTextAreaElement).value;
    this.value.set(nextValue);
    this.onChange(nextValue);
  }

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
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
