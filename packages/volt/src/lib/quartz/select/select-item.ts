import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { SelectDirective, SelectOptionDirective } from '@quartz-headless/primitives';
import { forwardClassFromHost } from '../../host-forwarding';
import { warnOnValueShownForLabel } from '../../select-label-warning';
import { cn } from '../../utils';
import { VOLT_VIRTUAL_HOST } from '../../virtual-options';
import type { VoltSelect } from './select';

/*
 * `data-selected` / `data-active` / `data-disabled` are written here, so the classes (and any
 * consumer CSS) never depend on Quartz's `data-qz-*`. Hovering an item focuses it, as the
 * ng-primitives one does, which is what lights up `focus:bg-muted`.
 */
@Component({
  selector: 'volt-select-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectOptionDirective],
  template: `
    <div
      #option="qzSelectOption"
      [qzSelectOption]="value()"
      [qzSelectOptionDisabled]="disabled()"
      [qzSelectVirtualKey]="virtualKey() ?? ''"
      [attr.data-selected]="option.selected() ? '' : null"
      [attr.data-active]="option.highlighted() ? '' : null"
      [attr.data-disabled]="disabled() ? '' : null"
      (pointerenter)="focusOnHover(option.element(), option.optionDisabled())"
      [class]="classes()"
    >
      <span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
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
          class="h-4 w-4 hidden group-data-[selected]:block"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
      <ng-content />
    </div>
  `,
})
export class VoltSelectItem {
  readonly value = input<unknown>(undefined);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Position in the whole collection. Needed only when the list is virtualized. */
  readonly index = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });

  private readonly select = inject(VOLT_VIRTUAL_HOST, { optional: true }) as VoltSelect | null;
  private readonly quartz = inject<SelectDirective<unknown>>(SelectDirective, { optional: true });
  protected readonly virtualKey = computed(() => {
    const index = this.index();
    return index === undefined ? null : (this.select?.keyAt(index) ?? null);
  });

  /** Classes for the inner element, merged over the defaults with `cn()`. */
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'group relative flex w-full cursor-pointer select-none items-center rounded-sm py-item-y pl-8 pr-2 text-sm outline-hidden focus:bg-muted focus:text-muted-foreground data-[active]:bg-muted data-[active]:text-muted-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50 transition-colors',
      this.class()
    )
  );

  constructor() {
    forwardClassFromHost();
    warnOnValueShownForLabel(this.select, this.value);
  }

  protected focusOnHover(element: HTMLElement, disabled: boolean): void {
    if (disabled) return;
    // A virtualized list keeps focus where it is and moves the active descendant instead.
    const key = this.virtualKey();
    if (key !== null) this.quartz?.activateVirtualOption(key);
    else element.focus({ preventScroll: true });
  }
}
