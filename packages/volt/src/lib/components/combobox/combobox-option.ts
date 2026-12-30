import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  computed,
  inject,
  numberAttribute,
} from '@angular/core';
import { NgpComboboxOption } from 'ng-primitives/combobox';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_VIRTUAL_COLLECTION } from '../../virtual-options';

@Component({
  selector: 'volt-combobox-option',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpComboboxOption],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <div
      ngpComboboxOption
      [ngpComboboxOptionValue]="value()"
      [ngpComboboxOptionDisabled]="disabled()"
      [ngpComboboxOptionIndex]="number()"
      [attr.aria-posinset]="position()"
      [attr.aria-setsize]="setSize()"
      (ngpComboboxOptionActivated)="activated.emit()"
      class="relative flex w-full cursor-pointer select-none items-center rounded-sm px-inset-xs py-item-y text-sm text-surface-foreground outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground data-[selected]:bg-primary data-[selected]:text-primary-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
    >
      <ng-content />
    </div>
  `,
})
export class VoltComboboxOption {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('contents', this.class()));

  readonly value = input.required<unknown>();
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly index = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly activated = output<void>();

  private readonly collection = inject(VOLT_VIRTUAL_COLLECTION, { optional: true });
  protected readonly number = computed(() => {
    const index = this.index();
    return index === undefined ? undefined : (this.collection?.optionNumber?.(index) ?? index);
  });
  // Only for a virtualized list: otherwise the options in the DOM already say where they are.
  protected readonly setSize = computed(() =>
    this.index() === undefined ? null : (this.collection?.virtualSize() ?? null)
  );
  protected readonly position = computed(() =>
    this.setSize() === null ? null : this.index()! + 1
  );
}
