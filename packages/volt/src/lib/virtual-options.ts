/*
 * Fixed-height windowing for long option lists, with no headless engine: it renders the rows the
 * viewport shows and tells the surrounding `volt-select` (or `volt-combobox`) what the whole
 * collection is, so keyboard navigation and the selection work over rows that are not in the DOM.
 */
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  InjectionToken,
  Injector,
  input,
  numberAttribute,
  signal,
  TemplateRef,
  viewChild,
  type Signal,
} from '@angular/core';

/** What a list host (`volt-select`, `volt-combobox`) reads from a virtual list inside it. */
export interface VoltVirtualSource {
  readonly items: Signal<readonly unknown[]>;
  readonly itemLabel: Signal<((item: unknown) => string) | undefined>;
  readonly itemDisabled: Signal<(item: unknown) => boolean>;
  scrollToIndex(index: number): void;
}

/** Implemented by the list hosts that accept a `volt-virtual-options`. */
export interface VoltVirtualHost {
  setVirtualSource(source: VoltVirtualSource | null): void;
}

export const VOLT_VIRTUAL_HOST = new InjectionToken<VoltVirtualHost | null>('VOLT_VIRTUAL_HOST');

/** How large the whole list is when only some of its options are mounted, else null. */
export interface VoltVirtualCollection {
  virtualSize(): number | null;
}

export const VOLT_VIRTUAL_COLLECTION = new InjectionToken<VoltVirtualCollection>(
  'VOLT_VIRTUAL_COLLECTION'
);

const objectKeys = new WeakMap<object, string>();
let nextObjectKey = 0;

/** A stable key for an option value: its identity for objects, the value itself for primitives. */
export function voltOptionKey(value: unknown): string {
  if (typeof value !== 'object' && typeof value !== 'function') {
    return `${typeof value}:${String(value)}`;
  }
  if (value === null) return 'null';
  let key = objectKeys.get(value);
  if (!key) {
    key = `object:${++nextObjectKey}`;
    objectKeys.set(value, key);
  }
  return key;
}

interface VirtualRow {
  readonly item: unknown;
  readonly index: number;
}

/**
 * The rows to mount: the window the viewport shows, plus the disabled rows at either end and the
 * first and last enabled ones, so a jump to Home or End knows which rows it may not land on.
 */
export function virtualRows(
  items: readonly unknown[],
  start: number,
  end: number,
  disabled: (item: unknown) => boolean
): VirtualRow[] {
  const indexes = new Set<number>();
  for (let index = start; index < end; index++) indexes.add(index);
  for (let index = 0; index < items.length; index++) {
    indexes.add(index);
    if (!disabled(items[index])) break;
  }
  for (let index = items.length - 1; index >= 0; index--) {
    indexes.add(index);
    if (!disabled(items[index])) break;
  }
  return [...indexes].sort((a, b) => a - b).map(index => ({ item: items[index], index }));
}

/**
 * Renders only the visible rows of `items`. Every row is `itemSize` pixels tall: variable heights,
 * groups and remote pagination are not supported. The template receives the item and its index in
 * the whole collection, which the option needs:
 *
 * ```html
 * <volt-virtual-options [items]="cities" [itemSize]="36">
 *   <ng-template let-city let-index="index">
 *     <volt-select-item [value]="city" [index]="index">{{ city.name }}</volt-select-item>
 *   </ng-template>
 * </volt-virtual-options>
 * ```
 */
@Component({
  selector: 'volt-virtual-options',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { class: 'block w-full', role: 'presentation' },
  template: `
    <div
      #viewport
      role="presentation"
      tabindex="-1"
      data-virtual-viewport
      class="w-full overflow-y-auto overscroll-contain"
      [style.height.px]="viewportHeight()"
      (scroll)="onScroll()"
    >
      <div role="presentation" class="relative w-full" [style.height.px]="totalHeight()">
        @for (row of rows(); track key(row.item)) {
          <div
            role="presentation"
            class="absolute inset-x-0 flex flex-col justify-center overflow-hidden whitespace-nowrap"
            [style.top.px]="row.index * itemSize()"
            [style.height.px]="itemSize()"
          >
            <ng-container
              *ngTemplateOutlet="template(); context: { $implicit: row.item, index: row.index }"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class VoltVirtualOptions implements VoltVirtualSource {
  /** The whole collection, already filtered and ordered. Values must be unique. */
  readonly items = input.required<readonly unknown[]>();
  /** Height of every row, in pixels. */
  readonly itemSize = input<number, unknown>(36, { transform: numberAttribute });
  /** Largest height of the scrolling area, in pixels. */
  readonly height = input<number, unknown>(240, { transform: numberAttribute });
  /** Rows mounted beyond each edge of the visible area. */
  readonly overscan = input<number, unknown>(4, { transform: numberAttribute });
  /** Text of an item, for typeahead over rows that are not mounted. */
  readonly itemLabel = input<(item: unknown) => string>();
  readonly itemDisabled = input<(item: unknown) => boolean>(() => false);

  private readonly projected = contentChild(TemplateRef);
  /** For a component that renders this one and cannot project its template. */
  readonly rowTemplate = input<TemplateRef<unknown>>();
  protected readonly template = computed(() => this.rowTemplate() ?? this.projected() ?? null);

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly injector = inject(Injector);
  private readonly offset = signal(0);

  protected readonly totalHeight = computed(() => this.items().length * this.itemSize());
  protected readonly viewportHeight = computed(() => Math.min(this.totalHeight(), this.height()));
  protected readonly rows = computed(() => {
    const size = this.itemSize();
    const count = this.items().length;
    const top = Math.min(this.offset(), Math.max(0, this.totalHeight() - this.viewportHeight()));
    const start = Math.max(0, Math.floor(top / size) - this.overscan());
    const end = Math.min(count, Math.ceil((top + this.height()) / size) + this.overscan());
    return virtualRows(this.items(), start, end, this.itemDisabled());
  });

  protected readonly key = voltOptionKey;

  constructor() {
    const host = inject(VOLT_VIRTUAL_HOST, { optional: true });
    host?.setVirtualSource(this);
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => host?.setVirtualSource(null));
    // A list that is taken out of the document and put back (a popup reopening) comes back
    // scrolled to the top: restore the offset the rows were rendered for.
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.applyOffset());
      observer.observe(this.viewport().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Scrolls the smallest distance that brings row `index` into view. */
  scrollToIndex(index: number): void {
    if (index < 0 || index >= this.items().length) return;
    const size = this.itemSize();
    const top = index * size;
    const height = this.viewportHeight();
    const current = this.offset();
    if (top < current) this.offset.set(top);
    else if (top + size > current + height) this.offset.set(top + size - height);
    this.applyOffset();
    // The popup may not be in the document yet when the selected row is asked for.
    afterNextRender(() => this.applyOffset(), { injector: this.injector });
  }

  protected onScroll(): void {
    this.offset.set(this.viewport().nativeElement.scrollTop);
  }

  private applyOffset(): void {
    const element = this.viewport().nativeElement;
    if (element.clientHeight && element.scrollTop !== this.offset()) {
      element.scrollTop = this.offset();
    }
  }
}
