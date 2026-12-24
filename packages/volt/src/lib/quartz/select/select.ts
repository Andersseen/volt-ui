import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ElementRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { OverlayPlacement } from '@quartz-headless/core';
import { SelectDirective, SelectTriggerDirective } from '@quartz-headless/primitives';
import { injectFormControlState } from '../../form-control-state';
import {
  forwardAttributesFromHost,
  forwardClassFromHost,
  forwardDescribedBy,
} from '../../host-forwarding';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';
import { overrideQuartzInput } from '../../quartz-ids';
import { cn } from '../../utils';
import type { VoltOverlayContainer, VoltOverlayFlip } from '../../overlay-types';
import {
  VOLT_VIRTUAL_HOST,
  voltOptionKey,
  type VoltVirtualHost,
  type VoltVirtualSource,
} from '../../virtual-options';
import { flipEnabled, toOverlayOptions } from '../../quartz-overlay-options';

const HOST_CLASSES = 'block w-full';
import { injectVoltId } from '../../volt-ids';

/*
 * Quartz Headless backend for `volt-select`; same selectors, inputs, model and Forms contract as
 * the ng-primitives one. `class` and `aria-label` belong to the trigger, as there.
 *
 * Volt's `value` is the scalar in single mode and an array in `multiple` mode, `undefined` when
 * empty. Quartz keeps two models (`value`, `values`) and `null` for empty; they meet here and only
 * here. Quartz's `*ChangeCommitted` outputs fire once per genuine user change and never for a
 * programmatic write, so a value written by Forms or by `[(value)]` is not echoed back.
 *
 * `container`, `flip` options, `allOptions` and `scrollToOption` are carried over: the last two,
 * like a `volt-virtual-options` in the popup, hand Quartz the whole collection (`virtualSelection`)
 * so navigation and typeahead work over rows that are not mounted. Positioning options apply on the
 * next open.
 *
 * The popup's template is declared here and handed to Quartz through `content`, a signal input
 * that a host directive cannot be bound to, hence `overrideQuartzInput`.
 */
@Component({
  selector: 'volt-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: HOST_CLASSES,
  },
  hostDirectives: [
    {
      directive: SelectDirective,
      inputs: ['multiple', 'disabled', 'compareWith', 'placement: dropdownPlacement'],
    },
  ],
  imports: [SelectTriggerDirective],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltSelect),
      multi: true,
    },
    { provide: VOLT_VIRTUAL_HOST, useExisting: forwardRef(() => VoltSelect) },
  ],
  template: `
    <!-- eslint-disable @angular-eslint/template/role-has-required-aria -- qzSelectTrigger binds aria-expanded and aria-controls -->
    <button
      #control
      qzSelectTrigger
      role="combobox"
      [attr.id]="triggerId"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || null"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-labelledby]="formControl.labelledBy()"
      [attr.aria-describedby]="formControl.describedBy()"
      [attr.data-invalid]="statusHooks()['data-invalid']"
      [attr.data-valid]="statusHooks()['data-valid']"
      [attr.data-touched]="statusHooks()['data-touched']"
      [attr.data-pristine]="statusHooks()['data-pristine']"
      [attr.data-dirty]="statusHooks()['data-dirty']"
      [attr.data-pending]="statusHooks()['data-pending']"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      [attr.data-open]="select.isOpen() ? '' : null"
      [attr.data-multiple]="multiple() ? '' : null"
      [attr.data-disabled]="isDisabled() ? '' : statusHooks()['data-disabled']"
      [attr.data-placeholder]="isEmpty() ? '' : null"
      [class]="triggerClasses()"
    >
      <span class="block text-left truncate flex-1 pointer-events-none">
        @if (isEmpty()) {
          <span class="text-muted-foreground">{{ placeholder() }}</span>
        } @else {
          {{ displayValue(value()) }}
        }
      </span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="h-4 w-4 opacity-50 shrink-0 pointer-events-none"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <!-- eslint-enable @angular-eslint/template/role-has-required-aria -->

    <ng-template #popup>
      <ng-content />
    </ng-template>
  `,
})
export class VoltSelect<T = unknown> implements ControlValueAccessor, VoltVirtualHost {
  protected readonly select = inject<SelectDirective<unknown>>(SelectDirective, { self: true });
  protected readonly formControlState = injectFormControlState();
  /** Quartz numbers trigger ids with a module-level counter; this one is application-scoped. */
  protected readonly triggerId = injectVoltId('volt-select-trigger');

  readonly placeholder = input('Select an option');
  readonly ariaLabel = input('');
  /** Same as `ariaLabel`, for the attribute spelling consumers write naturally. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- `ariaLabel` (1.0) already owns the camelCase name
  readonly ariaLabelAttribute = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Classes for the trigger button, merged over the defaults with `cn()`. */
  readonly class = input<string>('');
  /**
   * Ids of elements that describe the control, applied to the native element. Inside a
   * `volt-form-field` they are added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly value = model<unknown>(undefined);
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Exposes `aria-required` on the trigger. With `formControl`/`ngModel` it also adds Angular's required validator. */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly compareWith = input<(a: T, b: T) => boolean>(Object.is);
  readonly dropdownPlacement = input<OverlayPlacement>('bottom-start');
  /** `true` / `false`, their string spellings, or fallback placements and edge padding. */
  readonly flip = input<VoltOverlayFlip | string>(true);
  /** Element (or selector) the popup is rendered into; `'body'` is Quartz's own layer. */
  readonly container = input<VoltOverlayContainer>('body');
  /** Scrolls a virtualized list to an index. A `volt-virtual-options` provides its own. */
  readonly scrollToOption = input<((index: number) => void) | undefined>(undefined);
  /** The whole collection, when only part of it is rendered. */
  readonly allOptions = input<T[] | undefined>(undefined);
  readonly displayWith = input<(value: T) => string>(value => String(value));
  /** The default above: inputs are not set yet when the fields are. */
  private readonly defaultDisplayWith = this.displayWith();

  private readonly virtualSource = signal<VoltVirtualSource | null>(null);
  private readonly logicalOptions = computed(
    () => this.allOptions() ?? this.virtualSource()?.items()
  );
  private readonly virtualSelection = computed(() => {
    const items = this.logicalOptions();
    if (!items) return null;
    const source = this.virtualSource();
    const label = source?.itemLabel() ?? this.displayWith();
    const disabled = source?.itemDisabled();
    const scroll = this.scrollToOption();
    return {
      items: items.map(value => ({
        key: voltOptionKey(value),
        value,
        label: label(value as T),
        disabled: disabled?.(value) ?? false,
      })),
      scrollToIndex: (index: number) =>
        scroll ? scroll(index) : this.virtualSource()?.scrollToIndex(index),
    };
  });

  private readonly popup = viewChild.required<TemplateRef<unknown>>('popup');

  private readonly control = viewChild.required<ElementRef<HTMLElement>>('control');
  /** Registration with the surrounding `volt-form-field`: labels, descriptions, Forms status. */
  protected readonly formControl = injectVoltFormControl(() => this.triggerId);
  protected readonly statusHooks = computed(() => statusAttributes(this.formControl.status()));

  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  protected readonly isEmpty = computed(() => {
    const value = this.value();
    return value === undefined || value === null || (Array.isArray(value) && value.length === 0);
  });

  protected readonly triggerClasses = computed(() =>
    cn(
      'flex h-control-md w-full items-center justify-between rounded-md border-(length:--volt-control-border-width) border-input bg-background px-inset-sm py-2 text-sm ring-offset-background cursor-pointer placeholder:text-muted-foreground focus:outline-hidden focus:ring-(length:--ring-width) focus:ring-ring focus:ring-offset-(length:--ring-offset-width) disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1',
      this.class()
    )
  );

  private onChange: (value: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    forwardClassFromHost(HOST_CLASSES);
    forwardAttributesFromHost('aria-label');
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.control().nativeElement,
      () => this.formControl.field
    );

    const document = inject(DOCUMENT);
    overrideQuartzInput(
      this.select,
      'flip',
      computed(() => flipEnabled(this.flip()))
    );
    overrideQuartzInput(
      this.select,
      'overlayOptions',
      computed(() => {
        const flip = this.flip();
        return toOverlayOptions(
          { container: this.container(), flip: typeof flip === 'string' ? undefined : flip },
          document
        );
      })
    );
    overrideQuartzInput(this.select, 'virtualSelection', this.virtualSelection);
    overrideQuartzInput(
      this.select,
      'content',
      computed(() => this.popup())
    );
    // The popup sits against the trigger, as the ng-primitives one does (Quartz's default gap is 4).
    overrideQuartzInput(this.select, 'offset', signal(0));

    effect(() => {
      const value = this.value();
      const multiple = this.multiple();
      untracked(() => {
        if (multiple) this.select.values.set(this.toArray(value));
        else this.select.value.set(Array.isArray(value) ? (value[0] ?? null) : (value ?? null));
      });
    });
    effect(() => this.select.setFormDisabled(this.controlDisabled()));

    this.select.valueChangeCommitted.subscribe(value => this.commit(value));
    this.select.valuesChangeCommitted.subscribe(values => this.commit([...values]));
    this.select.touched.subscribe(() => this.onTouched());
  }

  /** @internal Without a `displayWith`, the trigger shows the value itself. */
  showsValueAsText(): boolean {
    return this.displayWith() === this.defaultDisplayWith;
  }

  protected displayValue(value: unknown): string {
    if (Array.isArray(value)) {
      return value.map(item => this.displayWith()(item as T)).join(', ');
    }

    return this.displayWith()(value as T);
  }

  private commit(value: unknown): void {
    this.value.set(value);
    this.onChange(value);
  }

  private toArray(value: unknown): unknown[] {
    if (Array.isArray(value)) return [...value];
    return value === undefined || value === null ? [] : [value];
  }

  /** @internal The key of the option at `index` of a virtualized collection. */
  keyAt(index: number): string | null {
    const items = this.logicalOptions();
    return items && index < items.length ? voltOptionKey(items[index]) : null;
  }

  /** @internal A `volt-virtual-options` inside the popup announces its collection. */
  setVirtualSource(source: VoltVirtualSource | null): void {
    this.virtualSource.set(source);
  }

  writeValue(value: unknown): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: unknown) => void): void {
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
