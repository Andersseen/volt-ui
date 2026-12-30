import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry tooltip surface: same classes as the ng-primitives one. Quartz positions it in its
 * body-level overlay layer and gives it `role="tooltip"` and the id the trigger is described by.
 */
@Component({
  selector: 'volt-tooltip-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [VoltThemeInherit],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltTooltipContent {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'fixed z-50 w-max max-w-xs select-none overflow-hidden has-[volt-tooltip-arrow]:overflow-visible rounded-sm bg-foreground px-3 py-1.5 text-xs leading-tight font-medium text-background shadow-md',
      this.class()
    )
  );
}
