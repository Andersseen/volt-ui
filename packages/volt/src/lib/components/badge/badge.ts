import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { badgeVariants, type BadgeVariants } from './variants';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltBadge {
  readonly variant = input<BadgeVariants['variant']>('solid');
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(badgeVariants({ variant: this.variant() }), this.class())
  );
}
