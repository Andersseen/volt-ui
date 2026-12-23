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
import { NgpTextarea } from 'ng-primitives/textarea';
import { VoltAriaInvalid } from '../../aria-invalid';
import { injectFormControlState } from '../../form-control-state';
import { injectFormFieldState } from 'ng-primitives/form-field';
import {
  forwardAttributesFromHost,
  forwardClassFromHost,
  forwardDescribedBy,
} from '../../host-forwarding';
import { textareaVariants, type TextareaVariants } from './variants';
import { injectVoltId } from '../../volt-ids';
import { cn } from '../../utils';
import { VoltControlStatus } from '../../ngp-control-status';

/**
 * Multi-line text input bound with `[(value)]`, `formControl` or `ngModel`.
 *
 * `class`, `id`, `aria-label` and `aria-describedby` belong to the native `<textarea>`: they are applied there and
 * removed from the host.
 */
@Component({
  selector: 'volt-textarea',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltControlStatus, NgpTextarea, VoltAriaInvalid],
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
      ngpTextarea
      [id]="controlId()"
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
    const formField = injectFormFieldState({ optional: true });
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => formField()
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
