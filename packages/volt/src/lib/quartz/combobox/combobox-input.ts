import { Directive, input } from '@angular/core';
import { ComboboxInputDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/* Quartz-entry combobox input part, for compositions built directly on Quartz's `qzCombobox`. */
@Directive({
  selector: 'input[voltComboboxInput]',
  standalone: true,
  hostDirectives: [ComboboxInputDirective],
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() ?? null',
  },
})
export class VoltComboboxInput {
  readonly id = input<string>();
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'flex h-control-md w-full rounded-md border-(length:--volt-control-border-width) border-input bg-background pl-inset-sm pr-10 py-1 text-sm text-foreground shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.class()
    )
  );
}
