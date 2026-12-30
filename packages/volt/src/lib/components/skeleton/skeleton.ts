import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { skeletonVariants, type SkeletonVariants } from './variants';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[style.width]': 'width()',
    '[style.height]': 'height()',
  },
  template: ``,
})
export class VoltSkeleton {
  readonly variant = input<SkeletonVariants['variant']>('rectangle');
  readonly class = input<string>('');
  readonly width = input<string>('100%');
  readonly height = input<string>('1rem');

  protected readonly classes = injectHostClasses(() =>
    cn(skeletonVariants({ variant: this.variant() }), this.class())
  );
}
