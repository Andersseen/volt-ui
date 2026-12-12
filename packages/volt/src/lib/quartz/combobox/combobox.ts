import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  contentChild,
  DOCUMENT,
  effect,
  ElementRef,
  forwardRef,
  inject,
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
  ComboboxDirective,
  ComboboxInputDirective,
  ComboboxListboxDirective,
  ComboboxTriggerDirective,
} from '@quartz-headless/primitives';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectVoltId } from '../../volt-ids';
import { VoltComboboxOption } from './combobox-option';
import { injectFormControlState } from '../../form-control-state';
import { forwardDescribedBy } from '../../host-forwarding';
import { onLabelClick } from '../../label-click';
import { injectVoltFormControl, statusAttributes } from '../form-field/form-field-state';
import { VOLT_VIRTUAL_HOST, VoltVirtualOptions, voltOptionKey } from '../../virtual-options';
import type { VoltOverlayContainer, VoltOverlayFlip } from '../../overlay-types';
import { flipEnabled, toOverlayOptions } from '../../quartz-overlay-options';

export type VoltComboboxFilterMode = 'local' | 'manual';

type VoltComboboxPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

/*
 * Quartz Headless backend for `volt-combobox`: same public contract as the ng-primitives one.
 *
 * Quartz's `ComboboxDirective` owns the popup (opened on focus, typing, ArrowDown/ArrowUp or the
 * toggle; closed on Escape, Tab, an outside pointer or a selection), the listbox and the
 * active-descendant navigation, and the option choice (single, multiple, `allowDeselect`,
 * `compareWith`). Volt keeps what its contract promises and Quartz 0.17 does not:
 *
 *  - the value is Volt's (`value`, Forms). Quartz drops a single selection as soon as the typed
 *    text stops matching its label; Volt keeps it while the user searches and writes its label
 *    back when the list closes, as the default backend does;
 *  - `queryChange` is the user's typing only, read from the input event — never the label written
 *    back after a selection, a Forms write or a close;
 *  - local filtering by `itemLabel` (`filterMode="local"`) or none at all (`"manual"`): Quartz's
 *    own filter is not used, so remote results are never filtered twice;
 *  - one polite live region outside the popup for loading, result-count and empty announcements
 *    (Quartz 0.17 only exposes `aria-busy`); the visible loading and empty rows are aria-hidden;
 *  - its own ControlValueAccessor (never `@quartz-headless/primitives/forms`).
 */
@Component({
  selector: 'volt-combobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltThemeInherit,
    ComboboxDirective,
    ComboboxInputDirective,
    ComboboxTriggerDirective,
    ComboboxListboxDirective,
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
    { provide: VOLT_VIRTUAL_HOST, useValue: null },
  ],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <div
      #root
      qzCombobox
      tabindex="-1"
      [content]="panel"
      [multiple]="multiple()"
      [disabled]="isDisabled()"
      [allowDeselect]="allowDeselect()"
      [compareWith]="compareWith()"
      [displayWith]="itemLabel()"
      [placement]="dropdownPlacement()"
      [flip]="flipOn()"
      [overlayOptions]="overlayOptions()"
      [virtualSelection]="$any(virtualSelection())"
      [offset]="0"
      [matchAnchorWidth]="false"
      [openOnFocus]="openOnFocus()"
      [loading]="loading()"
      (selected)="onSelected($event)"
      (valuesChangeCommitted)="onValues($event)"
      (opened)="onOpened()"
      (closed)="onClosed()"
      [attr.data-open]="open() ? '' : null"
      [attr.data-disabled]="isDisabled() ? '' : null"
      class="relative flex h-control-md w-full items-center justify-between rounded-md border-(length:--volt-control-border-width) border-input bg-background shadow-sm transition-colors focus-within:ring-(length:--ring-width) focus-within:ring-ring data-[disabled]:opacity-50"
    >
      <input
        #inputRef
        qzComboboxInput
        type="text"
        autocomplete="off"
        autocorrect="off"
        spellcheck="false"
        aria-haspopup="listbox"
        [id]="id()"
        [placeholder]="placeholder()"
        [attr.aria-label]="label()"
        [attr.aria-labelledby]="formControl.labelledBy()"
        [attr.aria-describedby]="formControl.describedBy()"
        [attr.aria-invalid]="formControlState.invalid() ? 'true' : null"
        [attr.data-invalid]="statusHooks()['data-invalid']"
        [attr.data-valid]="statusHooks()['data-valid']"
        [attr.data-touched]="statusHooks()['data-touched']"
        [attr.data-pristine]="statusHooks()['data-pristine']"
        [attr.data-dirty]="statusHooks()['data-dirty']"
        [attr.data-pending]="statusHooks()['data-pending']"
        [attr.data-open]="open() ? '' : null"
        [attr.data-disabled]="isDisabled() ? '' : null"
        (input)="onFilterChange($event)"
        (blur)="onTouched()"
        class="h-full min-w-0 flex-1 border-0 bg-transparent px-inset-sm py-1 text-sm text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50"
      />

      <button
        qzComboboxTrigger
        type="button"
        aria-haspopup="listbox"
        [id]="buttonId"
        [ariaLabel]="toggleLabel()"
        [disabled]="isDisabled()"
        [attr.data-open]="open() ? '' : null"
        [attr.data-disabled]="isDisabled() ? '' : null"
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

      <!-- Declared inside qzCombobox: the options inject it from the popup. -->
      <ng-template #panel>
        <div
          qzComboboxListbox
          voltThemeInherit
          [attr.aria-busy]="loading() ? 'true' : null"
          [style.width.px]="panelWidth()"
          [style.margin-left.px]="panelShift().x"
          [style.margin-top]="panelShift().y"
          class="absolute top-full left-0 z-50 mt-1 max-h-[240px] overflow-y-auto rounded-md border-(length:--border-width) border-border bg-popover p-1 text-popover-foreground shadow-md outline-hidden"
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
              <volt-combobox-option
                [value]="item"
                [index]="index"
                [disabled]="itemDisabled()(item)"
                [virtualKey]="optionKey(item)"
              >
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
              <volt-combobox-option
                [value]="item"
                [index]="$index"
                [disabled]="itemDisabled()(item)"
              >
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
      </ng-template>
    </div>

    <!--
      One polite live region per combobox, outside the popup. The visible loading and empty rows
      below are aria-hidden: this is the only place they are announced.
    -->
    <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ statusMessage() }}
    </span>

    <ng-template #defaultTemplate let-item>{{ itemLabel()(item) }}</ng-template>
  `,
})
export class VoltCombobox implements ControlValueAccessor {
  readonly class = input<string>('');

  protected readonly classes = computed(() => cn('block w-full', this.class()));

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
  readonly compareWith = input<(a: unknown, b: unknown) => boolean>(Object.is);
  readonly dropdownPlacement = input<VoltComboboxPlacement>('bottom');
  readonly flip = input<VoltOverlayFlip | string>(true);
  /** Element (or selector) the popup is rendered into; `'body'` is Quartz's own layer. */
  readonly container = input<VoltOverlayContainer>('body');
  protected readonly flipOn = computed(() => flipEnabled(this.flip()));
  private readonly document = inject(DOCUMENT);
  protected readonly overlayOptions = computed(() => {
    const flip = this.flip();
    return toOverlayOptions(
      { container: this.container(), flip: typeof flip === 'string' ? undefined : flip },
      this.document
    );
  });

  /**
   * The options to show. With `filterMode="local"` (default) they are narrowed by `itemLabel` as
   * the user types. With `"manual"` they are rendered exactly as supplied.
   */
  readonly items = input<unknown[]>([]);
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
  readonly itemLabel = input<(item: unknown) => string>(item =>
    typeof item === 'string' ? item : String(item)
  );
  readonly trackByFn = input<(index: number, item: unknown) => unknown>((_i, item) => item);
  /** Items that are listed but cannot be chosen. */
  readonly itemDisabled = input<(item: unknown) => boolean>(() => false);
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
  protected readonly reveal = (index: number): void => {
    const list = this.virtualList();
    if (list) list.scrollToIndex(index);
    else this.pendingReveal.set(index);
  };
  protected readonly optionKey = voltOptionKey;
  protected readonly virtualSelection = computed(() => {
    if (!this.virtual()) return null;
    const label = this.itemLabel();
    const disabled = this.itemDisabled();
    return {
      items: this.filteredItems().map(value => ({
        key: voltOptionKey(value),
        value,
        label: label(value),
        disabled: disabled(value),
      })),
      scrollToIndex: this.reveal,
    };
  });
  readonly optionTemplate = contentChild<TemplateRef<unknown>>(TemplateRef);

  private readonly combobox = viewChild.required(ComboboxDirective);
  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root');
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('inputRef');
  protected readonly buttonId = injectVoltId('volt-combobox-button');

  protected readonly filteredItems = computed(() => {
    if (this.filterMode() === 'manual') return this.items();
    // Filter by what the user typed, not by the input's text: with a value selected the input
    // shows its label, and filtering by that would offer nothing but the current selection.
    const filter = this.typedQuery().trim().toLowerCase();
    if (!filter) return this.items();
    return this.items().filter(item => this.itemLabel()(item).toLowerCase().includes(filter));
  });

  private readonly controlDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  /** What the user typed since the list last closed; '' while the input just shows the selection. */
  private readonly typedQuery = signal('');
  protected readonly open = signal(false);
  /** The popup is as wide as the whole field (input and toggle), measured when it opens. */
  protected readonly panelWidth = signal<number | null>(null);
  /**
   * Quartz 0.17 anchors the popup to the `<input>`; Volt's popup belongs to the whole field (input
   * and toggle). The difference between the two boxes, on the edge the placement aligns, moves the
   * popup from where Quartz put it to where the field is.
   */
  protected readonly panelShift = signal<{ x: number; y: string | null }>({ x: 0, y: null });

  protected readonly statusMessage = computed(() => {
    if (!this.open()) return '';
    if (this.loading()) return this.loadingText();
    if (!this.typedQuery().trim()) return '';
    const count = this.filteredItems().length;
    return count ? this.resultsText()(count) : this.emptyText();
  });

  protected readonly openOnFocus = signal(true);
  protected readonly formControlState = injectFormControlState();
  protected readonly formControl = injectVoltFormControl(() => this.id());
  protected readonly statusHooks = computed(() => statusAttributes(this.formControl.status()));
  private readonly changeDetector = inject(ChangeDetectorRef);

  private onChange: (value: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      const list = this.virtualList();
      const index = this.pendingReveal();
      if (!list || index === null) return;
      untracked(() => {
        this.pendingReveal.set(null);
        list.scrollToIndex(index);
      });
    });
    forwardDescribedBy(
      this.ariaDescribedby,
      () => this.inputRef().nativeElement,
      () => this.formControl.field
    );
    // A click on the field's label focuses the input; it must not open the list.
    onLabelClick(
      () => this.id(),
      () => {
        this.openOnFocus.set(false);
        this.changeDetector.detectChanges();
        setTimeout(() => this.openOnFocus.set(true));
      }
    );
    effect(() => {
      const value = this.value();
      untracked(() => this.showValue(value));
    });
    /*
     * Quartz 0.17 drops its selection as soon as the text stops matching it, and its own value
     * effect then rewrites the input from that (now empty) selection: the edit that caused it is
     * lost — "Angular" plus one keystroke becomes an empty field. The text the user typed is kept
     * here and put back once that effect has run.
     */
    effect(() => {
      const typed = this.typedText();
      const shown = this.combobox().inputValue();
      if (typed === null || shown === typed) return;
      untracked(() => {
        const input = this.inputRef().nativeElement;
        this.combobox().inputValue.set(typed);
        input.value = typed;
        // Rewriting the value moves the caret to the end; an edit in the middle stays where it was.
        if (this.typedCaret !== null && input.ownerDocument.activeElement === input) {
          input.setSelectionRange(this.typedCaret, this.typedCaret);
        }
      });
    });
  }

  /** What the user last typed, until a selection or closing the list replaces the text. */
  private readonly typedText = signal<string | null>(null);
  private typedCaret: number | null = null;

  protected onFilterChange(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.typedCaret = (event.target as HTMLInputElement).selectionStart;
    this.typedQuery.set(text);
    this.typedText.set(text);
    this.queryChange.emit(text);
  }

  /** Single mode: an option was chosen (or the selected one chosen again to deselect it). */
  protected onSelected(value: unknown): void {
    // Quartz reports `null` when typing cleared the selection: the typed text stays.
    if (value != null) this.typedText.set(null);
    if (this.multiple()) return;
    this.commit(value ?? undefined);
  }

  /** Multiple mode: an option was toggled in or out of the selection. */
  protected onValues(values: readonly unknown[]): void {
    this.typedText.set(null);
    this.commit([...values]);
  }

  protected onOpened(): void {
    const field = this.root().nativeElement.getBoundingClientRect();
    const anchor = this.inputRef().nativeElement.getBoundingClientRect();
    const [side, align] = this.dropdownPlacement().split('-');
    this.panelWidth.set(field.width || null);
    if (field.width && (side === 'bottom' || side === 'top')) {
      const x =
        align === 'start'
          ? field.left - anchor.left
          : align === 'end'
            ? field.right - anchor.right
            : field.left + field.width / 2 - (anchor.left + anchor.width / 2);
      const y = side === 'bottom' ? field.bottom - anchor.bottom : field.top - anchor.top;
      // Added to the popup's own 0.25rem gap (`mt-1`).
      this.panelShift.set({ x, y: `calc(0.25rem + ${y}px)` });
    } else {
      this.panelShift.set({ x: 0, y: null });
    }
    this.open.set(true);
  }

  protected onClosed(): void {
    this.typedText.set(null);
    this.open.set(false);
    this.typedQuery.set('');
    this.showValue(this.value());
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? undefined);
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.controlDisabled.set(isDisabled);
  }

  private commit(value: unknown): void {
    this.value.set(value);
    this.onChange(value);
  }

  /**
   * Hands Volt's value to Quartz (so its options show the selection) and writes the selection's
   * label into the input. Neither is user typing, so `queryChange` does not fire.
   */
  private showValue(value: unknown): void {
    const combobox = this.combobox();
    if (this.multiple()) {
      combobox.values.set(Array.isArray(value) ? value : value == null ? [] : [value]);
    } else {
      combobox.value.set(value ?? null);
    }
    const label = this.getValueLabel(value);
    combobox.inputValue.set(label);
    this.inputRef().nativeElement.value = label;
  }

  private getValueLabel(value: unknown): string {
    if (value === undefined || value === null) return '';
    if (Array.isArray(value)) return value.map(item => this.itemLabel()(item)).join(', ');
    return this.itemLabel()(value);
  }
}
