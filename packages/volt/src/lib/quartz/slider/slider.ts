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
  signal,
  untracked,
  viewChild,
  HostAttributeToken,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  SliderDirective,
  SliderRangeDirective,
  SliderThumbDirective,
  SliderTrackDirective,
} from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import { injectAttributeWriter } from '../../quartz-attributes';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { forwardDescribedBy } from '../../host-forwarding';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';

/*
 * Quartz Headless backend for `volt-slider`: same public contract as the ng-primitives one. Quartz's
 * `SliderDirective` owns the value grid (step snapping without floating-point drift, clamping),
 * pointer dragging on the root and the thumb's keyboard (arrows mirrored in RTL, Home / End,
 * PageUp / PageDown); its thumb writes `role="slider"` and the `aria-value*` attributes. Volt keeps
 * its own ControlValueAccessor (never `@quartz-headless/primitives/forms`), the `data-orientation`
 * / `data-disabled` hooks and the inline geometry the ng-primitives backend paints.
 */
@Component({
  selector: 'volt-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltSlider),
      multi: true,
    },
  ],
  hostDirectives: [SliderDirective],
  host: {
    '[class]': 'classes()',
    '[attr.aria-label]': 'null',
    '[attr.id]': 'hostId()',
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabledHook()',
    // \`disabled\` is an input, not a host attribute (the ng-primitives backend clears it too).
    '[attr.disabled]': 'null',
    '[attr.data-invalid]': "statusHooks()['data-invalid']",
    '[attr.data-valid]': "statusHooks()['data-valid']",
    '[attr.data-touched]': "statusHooks()['data-touched']",
    '[attr.data-pristine]': "statusHooks()['data-pristine']",
    '[attr.data-dirty]': "statusHooks()['data-dirty']",
    '[attr.data-pending]': "statusHooks()['data-pending']",
    '(focusout)': 'onTouched()',
  },
  imports: [SliderTrackDirective, SliderRangeDirective, SliderThumbDirective],
  template: `
    <div
      qzSliderTrack
      [attr.data-orientation]="orientation()"
      [attr.data-disabled]="disabledHook()"
      class="relative grow overflow-hidden rounded-pill border-(length:--volt-track-border-width) border-border bg-track data-[orientation=horizontal]:h-track data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-track"
    >
      <div
        qzSliderRange
        [attr.data-orientation]="orientation()"
        [attr.data-disabled]="disabledHook()"
        [style.width.%]="vertical() ? null : percent()"
        [style.height.%]="vertical() ? percent() : null"
        [style.inset-block-end.%]="vertical() ? 0 : null"
        class="absolute rounded-pill bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
      ></div>
    </div>
    <div
      #thumb
      qzSliderThumb
      [attr.id]="thumbId"
      [attr.aria-label]="ariaLabel() ?? hostLabel"
      [attr.aria-labelledby]="thumbField.labelledBy()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      [attr.data-orientation]="orientation()"
      [attr.data-disabled]="disabledHook()"
      [attr.data-press]="quartz.dragging() ? '' : null"
      [style.inset-inline-start.%]="vertical() ? null : percent()"
      [style.inset-block-start.%]="vertical() ? 100 - percent() : null"
      class="absolute block size-thumb -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-pill border-2 border-primary bg-background shadow-sm ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) aria-invalid:border-error data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[orientation=horizontal]:top-1/2 data-[orientation=vertical]:left-1/2 data-[press]:cursor-grabbing"
    ></div>
  `,
})
export class VoltSlider implements ControlValueAccessor, AfterViewChecked {
  protected readonly quartz = inject(SliderDirective, { self: true });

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

  protected readonly formControlState = injectFormControlState();

  readonly id = input<string>();
  readonly value = input<number, unknown>(0, { transform: numberAttribute });
  readonly min = input<number, unknown>(0, { transform: numberAttribute });
  readonly max = input<number, unknown>(100, { transform: numberAttribute });
  readonly step = input<number, unknown>(1, { transform: numberAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly ariaLabel = input<string>();
  /** A plain `aria-label="…"` written on the host names the thumb too: the host has no role. */
  protected readonly hostLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  /**
   * Ids of elements that describe the control, applied to the thumb. Inside a `volt-form-field` they are
   * added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly valueChange = output<number>();

  private readonly generatedId = injectVoltId('volt-slider');
  protected readonly hostId = computed(() => this.id() ?? this.generatedId);
  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  protected readonly percent = computed(() => this.quartz.percent());
  protected readonly disabledHook = computed(() => (this.quartz.isDisabled() ? '' : null));

  /** The slider's value, owned by Volt: Quartz reads and writes it as its `value` model. */
  private readonly current = signal(0);
  private readonly thumb = viewChild.required<ElementRef<HTMLElement>>('thumb');
  private readonly writeAttributes = injectAttributeWriter();

  protected readonly thumbId = injectVoltId('volt-slider-thumb');
  protected readonly thumbField = injectVoltFormControl(() => this.thumbId);
  protected readonly statusHooks = computed(() => statusAttributes(this.thumbField.status()));
  protected readonly describedBy = computed(() =>
    this.thumbField.field ? this.thumbField.describedBy() : this.ariaDescribedby() || null
  );

  private writtenByForm = false;
  private onChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    forwardDescribedBy(
      this.ariaDescribedby,
      () => undefined,
      () => this.thumbField.field
    );
    overrideQuartzInput(this.quartz, 'value', this.current);
    overrideQuartzInput(this.quartz, 'min', this.min);
    overrideQuartzInput(this.quartz, 'max', this.max);
    overrideQuartzInput(this.quartz, 'step', this.step);
    overrideQuartzInput(this.quartz, 'disabled', this.disabled);
    overrideQuartzInput(this.quartz, 'orientation', this.orientation);

    // Like mirrorValue, but the template's `value` (default 0) must not overwrite what a form
    // control wrote first: `value` is an input here, not a model the form could also set.
    let first = true;
    effect(() => {
      const next = this.value();
      untracked(() => {
        if (!(first && this.writtenByForm)) this.current.set(next);
        first = false;
      });
    });
    // Quartz emits once per user change (a key step, a new value reached while dragging), never
    // for a programmatic write — the same moments the ng-primitives backend reports.
    this.quartz.valueChangeCommitted.subscribe(value => {
      this.valueChange.emit(value);
      this.onChange(value);
    });
  }

  ngAfterViewChecked(): void {
    // Quartz's thumb is written for a <button>; Volt's is a <div> (as in the ng-primitives
    // backend), where `type` and `disabled` mean nothing. `aria-disabled` stays.
    this.writeAttributes(this.thumb().nativeElement, { type: null, disabled: null });
  }

  /**
   * A slider always shows a position, so it has no empty state to show for `null`: it returns to
   * where it rests without a form, its `value` input clamped into `min`/`max`. The control keeps
   * `null` until someone moves the thumb.
   */
  writeValue(value: number | null | undefined): void {
    this.writtenByForm = value != null;
    this.current.set(value ?? this.value());
  }

  registerOnChange(fn: (value: number) => void): void {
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
