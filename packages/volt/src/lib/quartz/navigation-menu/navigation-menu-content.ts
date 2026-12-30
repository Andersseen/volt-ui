import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../../components/theme/theme-scope';

/*
 * Quartz-entry submenu panel. Quartz renders it in its overlay while its item is open, names it
 * (`role="region"`, `aria-labelledby` its trigger) and gives it the id its trigger's
 * `aria-controls` points at. It is only ever rendered open, so `data-open` is constant.
 */
@Component({
  selector: 'volt-navigation-menu-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [VoltThemeInherit],
  host: {
    '[class]': 'classes()',
    'data-open': '',
    '[attr.data-orientation]': 'orientation()',
  },
  template: `<ng-content />`,
})
export class VoltNavigationMenuContent {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'fixed z-50 min-w-[8rem] overflow-hidden rounded-lg border-(length:--border-width) border-border bg-popover p-1 shadow-md hidden data-[open]:block',
      this.class()
    )
  );

  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly wrap = input<boolean, unknown>(false, { transform: booleanAttribute });
}
