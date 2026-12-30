import {
  type AfterViewChecked,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  untracked,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  RangeSliderDirective,
  RangeSliderRangeDirective,
  RangeSliderThumbDirective,
  RangeSliderTrackDirective,
} from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import { injectAttributeWriter } from '../../quartz-attributes';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { forwardDescribedBy } from '../../host-forwarding';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';
import { injectVoltId } from '../../volt-ids';

const THUMB_CLASSES =
  'absolute block size-thumb -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-pill border-2 border-primary bg-background shadow-sm ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) aria-invalid:border-error data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[orientation=horizontal]:top-1/2 data-[orientation=vertical]:left-1/2 data-[press]:cursor-grabbing';

/*
 * Quartz Headless backend for `volt-range-slider`: same public contract as the ng-primitives one.
 * Quartz's `RangeSliderDirective` owns the value grid (step snapping without floating-point drift,
 * bounds normalisation, a thumb never crossing the other), pointer dragging with capture and
 * cancellation, and each thumb's keyboard (arrows mirrored in RTL, Home / End, PageUp / PageDown).
 *
 * Volt keeps what Quartz does not give it: the `low` / `high` inputs with `lowChange` / `highChange`
 * (one event per user change, per thumb), the tuple ControlValueAccessor (never
 * `@quartz-headless/primitives/forms`: two CVAs), a `null` that returns to the `low` / `high`
 * inputs rather than to the full range, the `data-*` hooks and the inline geometry.
 */
@Component({
  selector: 'volt-range-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltRangeSlider),
      multi: true,
    },
  ],
  hostDirectives: [RangeSliderDirective],
  host: {
    '[class]': 'classes()',
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabledHook()',
    '[attr.disabled]': 'null',
    '[attr.data-invalid]': "statusHooks()['data-invalid']",
    '[attr.data-valid]': "statusHooks()['data-valid']",
    '[attr.data-touched]': "statusHooks()['data-touched']",
    '[attr.data-pristine]': "statusHooks()['data-pristine']",
    '[attr.data-dirty]': "statusHooks()['data-dirty']",
    '[attr.data-pending]': "statusHooks()['data-pending']",
    '(focusout)': 'onTouched()',
  },
  imports: [RangeSliderTrackDirective, RangeSliderRangeDirective, RangeSliderThumbDirective],
  template: `
    <div
      qzRangeSliderTrack
      [attr.data-orientation]="orientation()"
      [attr.data-disabled]="disabledHook()"
      class="relative grow overflow-hidden rounded-pill border-(length:--volt-track-border-width) border-border bg-track data-[orientation=horizontal]:h-track data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-track"
    >
      <div
        qzRangeSliderRange
        [attr.data-orientation]="orientation()"
        [attr.data-disabled]="disabledHook()"
        [style.inset-inline-start.%]="vertical() ? null : quartz.lowPercent()"
        [style.width.%]="vertical() ? null : quartz.highPercent() - quartz.lowPercent()"
        [style.inset-block-end.%]="vertical() ? quartz.lowPercent() : null"
        [style.height.%]="vertical() ? quartz.highPercent() - quartz.lowPercent() : null"
        class="absolute rounded-pill bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
      ></div>
    </div>
    <div
      #thumb
      qzRangeSliderThumb="low"
      [attr.id]="lowId"
      [attr.aria-label]="ariaLabelLow() || (thumbField.labelledBy() ? 'Minimum' : null)"
      [attr.aria-labelledby]="thumbName(lowId)"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      [attr.data-orientation]="orientation()"
      [attr.data-disabled]="disabledHook()"
      [attr.data-press]="quartz.activeThumb() === 'low' ? '' : null"
      [style.inset-inline-start.%]="vertical() ? null : quartz.lowPercent()"
      [style.inset-block-start.%]="vertical() ? 100 - quartz.lowPercent() : null"
      [class]="thumbClasses"
    ></div>
    <div
      #thumb
      qzRangeSliderThumb="high"
      [attr.id]="highId"
      [attr.aria-label]="ariaLabelHigh() || (thumbField.labelledBy() ? 'Maximum' : null)"
      [attr.aria-labelledby]="thumbName(highId)"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      [attr.data-orientation]="orientation()"
      [attr.data-disabled]="disabledHook()"
      [attr.data-press]="quartz.activeThumb() === 'high' ? '' : null"
      [style.inset-inline-start.%]="vertical() ? null : quartz.highPercent()"
      [style.inset-block-start.%]="vertical() ? 100 - quartz.highPercent() : null"
      [class]="thumbClasses"
    ></div>
  `,
})
export class VoltRangeSlider implements ControlValueAccessor, AfterViewChecked {
  protected readonly quartz = inject(RangeSliderDirective, { self: true });

  readonly class = input<string>('');

  // On the host, not as `data-[orientation=…]:` variants: a consumer's `h-72` has to replace the
  // default through `cn()`, and a variant would outrank it.
  protected readonly classes = injectHostClasses(() =>
    cn(
      'relative flex touch-none select-none items-center',
      this.orientation() === 'vertical' ? 'h-48 min-w-thumb flex-col' : 'min-h-thumb w-full',
      this.class()
    )
  );

  protected readonly thumbClasses = THUMB_CLASSES;
  protected readonly formControlState = injectFormControlState();

  readonly low = input<number, unknown>(0, { transform: numberAttribute });
  readonly high = input<number, unknown>(100, { transform: numberAttribute });
  readonly min = input<number, unknown>(0, { transform: numberAttribute });
  readonly max = input<number, unknown>(100, { transform: numberAttribute });
  readonly step = input<number, unknown>(1, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly ariaLabelLow = input<string>();
  readonly ariaLabelHigh = input<string>();
  /**
   * Ids of elements that describe the control, applied to the thumbs. Inside a `volt-form-field` they are
   * added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly lowChange = output<number>();
  readonly highChange = output<number>();

  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  protected readonly disabledHook = computed(() => (this.quartz.isDisabled() ? '' : null));

  private readonly thumbs = viewChildren<ElementRef<HTMLElement>>('thumb');
  private readonly writeAttributes = injectAttributeWriter();

  protected readonly lowId = injectVoltId('volt-range-slider-low');
  protected readonly highId = injectVoltId('volt-range-slider-high');
  protected readonly thumbField = injectVoltFormControl(() => this.lowId);
  protected readonly statusHooks = computed(() => statusAttributes(this.thumbField.status()));
  protected readonly describedBy = computed(() =>
    this.thumbField.field ? this.thumbField.describedBy() : this.ariaDescribedby() || null
  );

  /** In a field, a thumb is named by the field's label followed by its own name. */
  protected thumbName(thumbId: string): string | null {
    const labels = this.thumbField.labelledBy();
    return labels ? `${labels} ${thumbId}` : null;
  }

  private writtenByForm = false;
  private onChange: (value: [number, number]) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    forwardDescribedBy(
      this.ariaDescribedby,
      () => undefined,
      () => this.thumbField.field
    );
    overrideQuartzInput(this.quartz, 'min', this.min);
    overrideQuartzInput(this.quartz, 'max', this.max);
    overrideQuartzInput(this.quartz, 'step', this.step);
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    overrideQuartzInput(this.quartz, 'orientation', this.orientation);

    // Volt owns `low` / `high` and writes them into Quartz's models silently (a programmatic
    // write never reaches `valueChangeCommitted`). The template's defaults must not overwrite what
    // a form control wrote first.
    let first = true;
    effect(() => {
      const low = this.low();
      const high = this.high();
      untracked(() => {
        if (!(first && this.writtenByForm)) this.quartz.writeFormValue({ low, high });
        first = false;
      });
    });

    // Quartz commits the whole pair once per user change; Volt reports the thumb that moved, as
    // the ng-primitives backend does, and the tuple to the form control.
    let reported = this.quartz.range();
    this.quartz.valueChangeCommitted.subscribe(range => {
      const previous = reported;
      reported = range;
      if (range.low !== previous.low) this.lowChange.emit(range.low);
      if (range.high !== previous.high) this.highChange.emit(range.high);
      this.onChange([range.low, range.high]);
    });
    effect(() => {
      // A programmatic write moves the baseline too, so the next user change compares with it.
      const range = this.quartz.range();
      untracked(() => (reported = range));
    });
  }

  ngAfterViewChecked(): void {
    // Quartz's thumbs are written for a <button>; Volt's are <div>s (as in the ng-primitives
    // backend), where `type` and `disabled` mean nothing. `aria-disabled` stays.
    for (const thumb of this.thumbs()) {
      this.writeAttributes(thumb.nativeElement, { type: null, disabled: null });
    }
  }

  /** `null` returns both thumbs to the `low` and `high` inputs, as Slider does with `value`. */
  writeValue(value: [number, number] | null | undefined): void {
    if (value == null) {
      this.writtenByForm = false;
      this.quartz.writeFormValue({ low: this.low(), high: this.high() });
      return;
    }
    if (value.length !== 2) return;
    this.writtenByForm = true;
    this.quartz.writeFormValue({ low: value[0], high: value[1] });
  }

  registerOnChange(fn: (value: [number, number]) => void): void {
    this.onChange = fn;
    this.formControlState.rebind();
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.quartz.setFormDisabled(isDisabled);
  }
}
