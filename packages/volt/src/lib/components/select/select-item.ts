import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  computed,
  inject,
  numberAttribute,
} from '@angular/core';
import { NgpSelectOption } from 'ng-primitives/select';
import { forwardClassFromHost } from '../../host-forwarding';
import { warnOnValueShownForLabel } from '../../select-label-warning';
import { cn } from '../../utils';
import { VOLT_VIRTUAL_HOST } from '../../virtual-options';
import type { VoltSelect } from './select';

@Component({
  selector: 'volt-select-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpSelectOption],
  template: `
    <div
      ngpSelectOption
      [ngpSelectOptionValue]="value()"
      [ngpSelectOptionDisabled]="disabled()"
      [ngpSelectOptionIndex]="number()"
      [attr.aria-posinset]="position()"
      [attr.aria-setsize]="size()"
      [attr.aria-disabled]="disabled() ? 'true' : null"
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
  private readonly select = inject(VOLT_VIRTUAL_HOST, { optional: true }) as VoltSelect | null;
  readonly value = input<unknown>(undefined);
  /** Position in the whole collection. Needed only when the list is virtualized. */
  readonly index = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  protected readonly position = computed(() => {
    const index = this.index();
    return index === undefined ? null : index + 1;
  });
  protected readonly number = computed(() => {
    const index = this.index();
    return index === undefined ? undefined : (this.select?.optionNumber(index) ?? index);
  });
  protected readonly size = computed(() =>
    this.index() === undefined ? null : (this.select?.logicalSize() ?? null)
  );
  readonly disabled = input(false, { transform: booleanAttribute });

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
}
