import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-separator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The separator semantics are three static attributes, written here rather than borrowed from a
  // headless engine, so one implementation serves the ng-primitives and Quartz entry points.
  host: {
    role: 'separator',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.data-orientation]': 'orientation()',
    '[class]': 'classes()',
  },
  template: ``,
})
export class VoltSeparator {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'block shrink-0 bg-border',
      this.orientation() === 'vertical' ? 'w-px h-full' : 'h-px w-full',
      this.class()
    )
  );
}
