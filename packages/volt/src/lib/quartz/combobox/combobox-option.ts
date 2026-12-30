import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  untracked,
  viewChild,
  numberAttribute,
} from '@angular/core';
import { ComboboxOptionDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry option: `role="option"` in the combobox's listbox, registered with Quartz's
 * active-descendant navigation. Volt writes the `data-selected` / `data-active` / `data-disabled`
 * hooks the default backend's classes key on. `index` is accepted for API parity (the
 * ng-primitives backend uses it for virtual scrolling); Quartz identifies a virtual row by
 * `virtualKey` instead.
 */
@Component({
  selector: 'volt-combobox-option',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComboboxOptionDirective],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <div
      [qzComboboxOption]="value()"
      [qzComboboxOptionDisabled]="disabled()"
      [qzComboboxVirtualKey]="virtualKey() ?? ''"
      tabindex="-1"
      [attr.data-selected]="option().selected() ? '' : null"
      [attr.data-active]="option().active() ? '' : null"
      [attr.data-disabled]="disabled() ? '' : null"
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
  /** Set by a virtualized `volt-combobox`: the key of this option in the whole collection. */
  readonly virtualKey = input<string | null>(null);
  /** Emits when the option becomes the active (highlighted) one. */
  readonly activated = output<void>();

  protected readonly option = viewChild.required(ComboboxOptionDirective);

  constructor() {
    effect(() => {
      if (this.option().active()) untracked(() => this.activated.emit());
    });
  }
}
