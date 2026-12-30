import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PopoverDirective } from '@quartz-headless/primitives';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry popover surface: the same classes as the ng-primitives one, `role="dialog"`
 * (what its trigger announces with `aria-haspopup`), and the theme scope of the trigger carried
 * into the overlay layer.
 */
@Component({
  selector: 'volt-popover-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [PopoverDirective, VoltThemeInherit],
  host: {
    role: 'dialog',
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltPopoverContent {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'fixed z-50 w-72 rounded-lg border-(length:--border-width) border-border bg-popover p-panel text-popover-foreground shadow-md outline-hidden',
      this.class()
    )
  );
}
