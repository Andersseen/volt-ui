import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { Placement } from '@floating-ui/dom';
import { NgpSelect, NgpSelectPortal, provideSelectState } from 'ng-primitives/select';
import type { NgpFlipInput } from 'ng-primitives/portal';
import { injectFormControlState } from '../../form-control-state';
import {
  forwardAttributesFromHost,
  forwardClassFromHost,
  forwardDescribedBy,
} from '../../host-forwarding';
import { injectFormFieldState } from 'ng-primitives/form-field';
import { cn } from '../../utils';
import {
  VOLT_VIRTUAL_HOST,
  type VoltVirtualHost,
  type VoltVirtualSource,
} from '../../virtual-options';
import { ngpVirtualList } from '../../ngp-virtual-list';
import { VoltControlStatus } from '../../ngp-control-status';

const HOST_CLASSES = 'block w-full';

/**
 * Custom select with a native `<button>` trigger. `class` and `aria-label` belong to the trigger:
 * they are applied there and removed from the host, which stays a full-width block.
 */
@Component({
  selector: 'volt-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: HOST_CLASSES,
  },
  imports: [VoltControlStatus, NgpSelect, NgpSelectPortal],
  providers: [
    provideSelectState(),
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltSelect),
      multi: true,
    },
    { provide: VOLT_VIRTUAL_HOST, useExisting: forwardRef(() => VoltSelect) },
  ],
  template: `
    <button
      ngpSelect
      type="button"
      [ngpSelectDropdownPlacement]="dropdownPlacement()"
      [ngpSelectValue]="value()"
      [ngpSelectDisabled]="isDisabled()"
      [ngpSelectMultiple]="multiple()"
      [ngpSelectCompareWith]="compareWith()"
      [ngpSelectDropdownContainer]="container()"
      [ngpSelectDropdownFlip]="flip()"
      [ngpSelectScrollToOption]="revealOption()"
      [ngpSelectOptions]="logicalOptions()"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || null"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
      (ngpSelectValueChange)="onValueChange($event)"
      (ngpSelectOpenChange)="onOpenChange($event)"
      (blur)="onTriggerBlur($event)"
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

    <ng-template ngpSelectPortal>
      <ng-content />
    </ng-template>
  `,
})
export class VoltSelect<T = unknown> implements ControlValueAccessor, VoltVirtualHost {
  protected readonly formControlState = injectFormControlState();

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
  readonly dropdownPlacement = input<Placement>('bottom-start');
  readonly container = input<string | HTMLElement | null>('body');
  readonly flip = input<NgpFlipInput, NgpFlipInput>(true, {
    transform: (value: NgpFlipInput) => {
      if (typeof value === 'string') {
        return value === 'true';
      }
      return value;
    },
  });
  readonly scrollToOption = input<((index: number) => void) | undefined>(undefined);
  readonly allOptions = input<T[] | undefined>(undefined);
  readonly displayWith = input<(value: T) => string>(value => String(value));
  /** The default above: inputs are not set yet when the fields are. */
  private readonly defaultDisplayWith = this.displayWith();

  private readonly virtualSource = signal<VoltVirtualSource | null>(null);
  /** What a `volt-virtual-options` in the popup holds, as ng-primitives has to see it. */
  private readonly virtualList = ngpVirtualList({
    items: () => this.virtualSource()?.items(),
    disabled: () => this.virtualSource()?.itemDisabled() ?? (() => false),
    selected: () => item => this.isSelected(item),
    open: () => this.trigger().open(),
    active: () => this.trigger().activeDescendantManager,
  });
  protected readonly logicalOptions = computed(
    () => this.virtualList.options() ?? this.allOptions()
  );
  protected readonly revealOption = computed(() => {
    const own = this.scrollToOption();
    if (own) return (index: number) => own(this.virtualList.rowOf(index));
    const source = this.virtualSource();
    return source
      ? (index: number) => source.scrollToIndex(this.virtualList.rowOf(index))
      : undefined;
  });

  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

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
    const formField = injectFormFieldState({ optional: true });
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.triggerElement().nativeElement,
      () => formField()
    );
  }

  private readonly trigger = viewChild.required(NgpSelect);
  private readonly triggerElement = viewChild.required(NgpSelect, { read: ElementRef });
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  /**
   * Touched means the reader left the field. A pointer press on an option moves focus from the trigger
   * into the popup, which blurred the trigger before the value was committed: a required select was
   * reported touched and invalid while the reader was still choosing, flashing its error (and
   * announcing an alert). Focus that moves into this select's own popup is not leaving the field.
   */
  protected onTriggerBlur(event: FocusEvent): void {
    const next = event.relatedTarget;
    const popupId = this.triggerElement().nativeElement.getAttribute('aria-controls');
    const popup = popupId ? this.document.getElementById(popupId) : null;
    if (popup && next instanceof Node && popup.contains(next)) return;
    this.onTouched();
  }

  /** The popup closed while focus was inside it and then moved elsewhere (a click outside): left the field. */
  protected onOpenChange(open: boolean): void {
    if (open) return;
    afterNextRender(
      () => {
        const active = this.document.activeElement;
        const trigger = this.triggerElement().nativeElement;
        const elsewhere =
          !!active &&
          active !== trigger &&
          active !== this.document.body &&
          active.isConnected &&
          !active.closest('[role="listbox"]');
        if (elsewhere) this.onTouched();
      },
      { injector: this.injector }
    );
  }

  protected onValueChange(value: unknown): void {
    this.value.set(value);
    this.onChange(value);
    if (!this.multiple()) this.restoreFocusAfterClose();
  }

  /** Nothing selected: `undefined`, `null` or an empty array — not every falsy value (`0`, `''`). */
  protected readonly isEmpty = computed(() => {
    const value = this.value();
    return value === undefined || value === null || (Array.isArray(value) && value.length === 0);
  });

  /**
   * A pointer selection closes the popup while focus sits on the clicked option, which is then
   * removed, so focus fell to <body>; the combobox pattern returns it to the trigger. Runs after the
   * next render, and only when focus is lost (on the closing popup or on <body>) — focus the user
   * moved elsewhere is left alone.
   */
  private restoreFocusAfterClose(): void {
    afterNextRender(
      () => {
        const active = this.document.activeElement;
        const lost =
          !active ||
          active === this.document.body ||
          !active.isConnected ||
          // still on an option of the popup that is closing (it leaves after its exit animation)
          !!active.closest('[role="listbox"]');
        if (lost) this.trigger().focus();
      },
      { injector: this.injector }
    );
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

  /** @internal Number of options in the virtualized collection. */
  logicalSize(): number | null {
    return this.virtualSource()?.items().length ?? this.allOptions()?.length ?? null;
  }

  /** @internal ng-primitives' number for the option at `index` of the collection. */
  optionNumber(index: number): number {
    return this.virtualList.numberOf(index);
  }

  /** @internal */
  pinnedRows(): readonly number[] {
    return this.virtualList.pinned();
  }

  private isSelected(item: unknown): boolean {
    const value = this.value();
    const same = this.compareWith();
    if (value === undefined) return false;
    if (!this.multiple()) return same(item as T, value as T);
    return Array.isArray(value) && value.some(entry => same(item as T, entry as T));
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
