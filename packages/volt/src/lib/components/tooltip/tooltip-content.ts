import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpTooltip } from 'ng-primitives/tooltip';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../theme/theme-scope';

@Component({
  selector: 'volt-tooltip-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpTooltip, VoltThemeInherit],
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
