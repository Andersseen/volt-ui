import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  forwardRef,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  NgpCombobox,
  NgpComboboxButton,
  NgpComboboxDropdown,
  NgpComboboxInput,
  NgpComboboxPortal,
  type NgpComboboxPlacement,
} from 'ng-primitives/combobox';
import type { NgpFlipInput } from 'ng-primitives/portal';
import { VoltComboboxOption } from './combobox-option';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';
import { VoltThemeInherit } from '../theme/theme-scope';
import { injectFormFieldState } from 'ng-primitives/form-field';
import { forwardDescribedBy } from '../../host-forwarding';
import { onLabelClick } from '../../label-click';
import {
  VOLT_VIRTUAL_COLLECTION,
  VOLT_VIRTUAL_HOST,
  VoltVirtualOptions,
  type VoltVirtualCollection,
  type VoltVirtualHost,
} from '../../virtual-options';
import { ngpVirtualList } from '../../ngp-virtual-list';
import { VoltControlStatus } from '../../ngp-control-status';
import { injectFormControlState } from '../../form-control-state';

export type VoltComboboxFilterMode = 'local' | 'manual';

@Component({
  selector: 'volt-combobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltControlStatus,
    VoltThemeInherit,
    NgpCombobox,
    NgpComboboxInput,
    NgpComboboxButton,
    NgpComboboxDropdown,
    NgpComboboxPortal,
    VoltComboboxOption,
    VoltVirtualOptions,
    NgTemplateOutlet,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VoltCombobox),
      multi: true,
    },
    // The virtual list is this component's own: it must not announce itself to a surrounding select.
    { provide: VOLT_VIRTUAL_HOST, useExisting: forwardRef(() => VoltCombobox) },
    { provide: VOLT_VIRTUAL_COLLECTION, useExisting: forwardRef(() => VoltCombobox) },
  ],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <div
      #combobox="ngpCombobox"
      ngpCombobox
      [ngpComboboxValue]="value()"
      [ngpComboboxMultiple]="multiple()"
      [ngpComboboxDisabled]="isDisabled()"
      [ngpComboboxAllowDeselect]="allowDeselect()"
      [ngpComboboxCompareWith]="compareWith()"
      [ngpComboboxDropdownPlacement]="dropdownPlacement()"
      [ngpComboboxDropdownContainer]="container()"
      [ngpComboboxDropdownFlip]="flip()"
      [ngpComboboxScrollToOption]="virtual() ? reveal : scrollToOption()"
      [ngpComboboxOptions]="virtualRows.options() ?? allOptions()"
      (ngpComboboxValueChange)="onValueChange($event)"
      (ngpComboboxOpenChange)="onOpenChange($event)"
      class="relative flex h-control-md w-full items-center justify-between rounded-md border-(length:--volt-control-border-width) border-input bg-background shadow-sm transition-colors focus-within:ring-(length:--ring-width) focus-within:ring-ring data-[disabled]:opacity-50"
    >
      <input
        #inputRef
        ngpComboboxInput
        [id]="id()"
        [placeholder]="placeholder()"
        [attr.aria-label]="label()"
        (focus)="onInputFocus(combobox)"
        (input)="onFilterChange($event, combobox)"
        (blur)="onInputBlur($event, combobox)"
        class="h-full min-w-0 flex-1 border-0 bg-transparent px-inset-sm py-1 text-sm text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50"
      />

      <button
        ngpComboboxButton
        type="button"
        [attr.aria-label]="toggleLabel()"
        class="inline-flex h-full w-control-dense shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        *ngpComboboxPortal
        ngpComboboxDropdown
        voltThemeInherit
        [attr.aria-busy]="loading() ? 'true' : null"
        class="absolute top-full left-0 z-50 mt-1 max-h-[240px] w-[var(--ngp-combobox-width)] overflow-y-auto rounded-md border-(length:--border-width) border-border bg-popover p-1 text-popover-foreground shadow-md outline-hidden"
      >
        @if (loading()) {
          <div
            class="flex items-center gap-2 px-inset-xs py-item-y text-sm text-muted-foreground"
            role="presentation"
            data-combobox-loading
            aria-hidden="true"
          >
            <svg
              class="size-4 animate-spin motion-reduce:animate-none"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            {{ loadingText() }}
          </div>
        }
        @if (virtual() && filteredItems().length) {
          <volt-virtual-options
            [items]="filteredItems()"
            [itemSize]="itemSize()"
            [height]="230"
            [itemLabel]="itemLabel()"
            [itemDisabled]="itemDisabled()"
            [rowTemplate]="row"
          />
          <ng-template #row let-item let-index="index">
            <volt-combobox-option [value]="item" [index]="index" [disabled]="itemDisabled()(item)">
              <ng-container
                *ngTemplateOutlet="
                  optionTemplate() || defaultTemplate;
                  context: { $implicit: item }
                "
              />
            </volt-combobox-option>
          </ng-template>
        } @else {
          @for (item of filteredItems(); track trackByFn()($index, item)) {
            <volt-combobox-option [value]="item" [index]="$index" [disabled]="itemDisabled()(item)">
              <ng-container
                *ngTemplateOutlet="
                  optionTemplate() || defaultTemplate;
                  context: { $implicit: item }
                "
              />
            </volt-combobox-option>
          } @empty {
            @if (!loading()) {
              <div
                class="px-inset-xs py-item-y text-sm text-muted-foreground"
                role="presentation"
                data-combobox-empty
                aria-hidden="true"
              >
                {{ emptyText() }}
              </div>
            }
          }
        }
      </div>
    </div>

    <!--
      One polite live region per combobox, outside the portalled dropdown. The visible loading and
      empty rows above are aria-hidden: this is the only place they are announced.
    -->
    <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ statusMessage() }}
    </span>

    <ng-template #defaultTemplate let-item>{{ itemLabel()(item) }}</ng-template>
  `,
})
export class VoltCombobox<T = unknown>
  implements ControlValueAccessor, VoltVirtualHost, VoltVirtualCollection
{
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('block w-full', this.class()));

  readonly id = input(injectVoltId('volt-combobox'));
  readonly label = input<string>();
  /**
   * Ids of elements that describe the control, applied to the input. Inside a `volt-form-field` they are
   * added to the hint and error descriptions, not replacing them.
   */
  readonly ariaDescribedby = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  readonly value = model<unknown>();
  readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly allowDeselect = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly compareWith = input<(a: T, b: T) => boolean>(Object.is);
  readonly dropdownPlacement = input<NgpComboboxPlacement>('bottom');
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
  readonly allOptions = input<unknown[] | undefined>(undefined);

  /**
   * The options to show. With `filterMode="local"` (default) they are narrowed by `itemLabel` as
   * the user types. With `"manual"` they are rendered exactly as supplied.
   */
  readonly items = input<T[]>([]);
  /**
   * Who narrows `items` while the user types.
   *
   * - `local` (default): Volt keeps the items whose label contains the typed text.
   * - `manual`: `items` are already the answer (a server search, a filtered store). Listen to
   *   `(queryChange)`, fetch, and pass the results back; Volt never filters them again.
   */
  readonly filterMode = input<VoltComboboxFilterMode>('local');
  /** Show a loading row (and announce it). Only meaningful with `filterMode="manual"`, but harmless otherwise. */
  readonly loading = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly loadingText = input<string>('Loading…');
  /** Accessible name of the icon-only button that opens the list. Set it in your app's language. */
  readonly toggleLabel = input<string>('Toggle dropdown');
  /** Shown when there are no options and nothing is loading. Interpolate the query yourself for "No matches for …". */
  readonly emptyText = input<string>('No results found.');
  /** Announced to screen readers when results arrive for a typed query. */
  readonly resultsText = input<(count: number) => string>(count =>
    count === 1 ? '1 result available.' : `${count} results available.`
  );
  /**
   * The text the user typed into the field. Emits on typing only — never when Volt writes the
   * selected option's label back into the input after a selection or a close — so it is safe to
   * start a request from it. It is not the value: that is `value` / `(valueChange)`.
   */
  readonly queryChange = output<string>();
  readonly placeholder = input<string>('Select...');
  readonly itemLabel = input<(item: T) => string>(item =>
    typeof item === 'string' ? item : String(item)
  );
  readonly trackByFn = input<(index: number, item: T) => unknown>((_i, item) => item);
  /** Items that are listed but cannot be chosen. */
  readonly itemDisabled = input<(item: T) => boolean>(() => false);
  /**
   * Mount only the rows on screen, for long lists. Every row is `itemSize` pixels tall; values must
   * be unique. Variable heights, groups and remote pagination are not supported.
   */
  readonly virtual = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Height of a row of a `virtual` list, in pixels. */
  readonly itemSize = input<number, unknown>(36, { transform: numberAttribute });

  private readonly virtualList = viewChild(VoltVirtualOptions);
  /** The row asked for before the list existed. */
  private readonly pendingReveal = signal<number | null>(null);
  protected readonly reveal = (option: number): void => {
    const index = this.virtualRows.rowOf(option);
    const list = this.virtualList();
    if (list) list.scrollToIndex(index);
    else this.pendingReveal.set(index);
  };
  readonly optionTemplate = contentChild<TemplateRef<unknown>>(TemplateRef);

  private readonly inputRef = viewChild('inputRef', { read: ElementRef<HTMLInputElement> });

  protected readonly filteredItems = computed(() => {
    if (this.filterMode() === 'manual') {
      return this.items();
    }

    // Filter by what the user typed, not by the input's text: with a value selected the input
    // shows its label, and filtering by that would offer nothing but the current selection.
    const filter = this.typedQuery().trim().toLowerCase();

    if (!filter) {
      return this.items();
    }

    return this.items().filter(item => this.itemLabel()(item).toLowerCase().includes(filter));
  });
  private readonly primitive = viewChild(NgpCombobox);
  /** The filtered list as ng-primitives has to see it while it is virtualized. */
  protected readonly virtualRows = ngpVirtualList({
    items: () => (this.virtual() ? this.filteredItems() : undefined),
    disabled: () => this.itemDisabled() as (item: unknown) => boolean,
    selected: () => item => this.isSelected(item),
    open: () => this.open(),
    active: () => this.primitive()?.activeDescendantManager,
  });
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  /** What the user typed since the dropdown last closed; '' while the input just shows the selection. */
  private readonly typedQuery = signal('');
  private readonly open = signal(false);

  protected readonly statusMessage = computed(() => {
    if (!this.open()) return '';
    if (this.loading()) return this.loadingText();
    if (!this.typedQuery().trim()) return '';
    const count = this.filteredItems().length;
    return count ? this.resultsText()(count) : this.emptyText();
  });
  private readonly controlDisabled = signal(false);
  private focusFromLabel = false;
  private readonly formControlState = injectFormControlState();
  private onChange: (value: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    const formField = injectFormFieldState({ optional: true });
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.inputRef()?.nativeElement,
      () => formField()
    );
    // A click on the field's label focuses the input; it must not open the list.
    onLabelClick(
      () => this.id(),
      () => {
        this.focusFromLabel = true;
        setTimeout(() => (this.focusFromLabel = false));
      }
    );

    effect(() => {
      const list = this.virtualList();
      const index = this.pendingReveal();
      if (!list || index === null) return;
      untracked(() => {
        this.pendingReveal.set(null);
        list.scrollToIndex(index);
      });
    });

    effect(() => {
      const value = this.value();
      const label = this.getValueLabel(value);

      const input = this.inputRef();
      if (input) {
        input.nativeElement.value = label;
      }
    });
  }

  protected async onInputFocus(combobox: NgpCombobox): Promise<void> {
    if (this.focusFromLabel) return;
    await combobox.openDropdown();
    this.dismissOutsideFocus(combobox, this.inputRef()?.nativeElement.ownerDocument.activeElement);
  }

  protected onInputBlur(event: FocusEvent, combobox: NgpCombobox): void {
    this.dismissOutsideFocus(combobox, event.relatedTarget);
    this.onTouched();
  }

  private dismissOutsideFocus(combobox: NgpCombobox, target: EventTarget | null | undefined): void {
    const input = this.inputRef()?.nativeElement;
    const overlay = combobox.overlay();
    if (!input || !overlay) return;

    if (
      target instanceof Node &&
      (input.parentElement?.contains(target) ||
        overlay.getElements().some(element => element.contains(target)))
    ) {
      return;
    }

    // ng-primitives schedules both show and ordinary hide. Cancel a pending show on blur and
    // remove an open list from the dismiss stack before the next Escape can reach it.
    overlay.hide({ immediate: true });
  }

  protected onFilterChange(event: Event, combobox: NgpCombobox): void {
    const text = (event.target as HTMLInputElement).value;
    this.typedQuery.set(text);
    this.queryChange.emit(text);
    void combobox.openDropdown();
  }

  protected onValueChange(value: unknown): void {
    this.value.set(value);
    this.onChange(value);
    this.syncFilterWithValue();
  }

  protected onOpenChange(open: boolean): void {
    this.open.set(open);
    if (!open) {
      this.typedQuery.set('');
      this.syncFilterWithValue();
    }
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? undefined);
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

  private syncFilterWithValue(): void {
    const value = this.value();
    const label = this.getValueLabel(value);

    const input = this.inputRef();
    if (input) {
      input.nativeElement.value = label;
    }
  }

  /** @internal The list is a view child, so there is nothing to register. */
  setVirtualSource(): void {
    // Read through `virtualList` instead.
  }

  /** @internal */
  pinnedRows(): readonly number[] {
    return this.virtualRows.pinned();
  }

  /** @internal ng-primitives' number for the option at `index` of the filtered list. */
  optionNumber(index: number): number {
    return this.virtualRows.numberOf(index);
  }

  private isSelected(item: unknown): boolean {
    const value = this.value();
    const same = this.compareWith();
    if (value === undefined) return false;
    if (!this.multiple()) return same(item as T, value as T);
    return Array.isArray(value) && value.some(entry => same(item as T, entry as T));
  }

  /** @internal What a virtualized option is a part of: the list as filtered now. */
  virtualSize(): number | null {
    return this.virtual() ? this.filteredItems().length : null;
  }

  private getValueLabel(value: unknown): string {
    if (value === undefined || value === null) {
      return '';
    }

    if (Array.isArray(value)) {
      return value.map(item => this.itemLabel()(item as T)).join(', ');
    }

    return this.itemLabel()(value as T);
  }
}
