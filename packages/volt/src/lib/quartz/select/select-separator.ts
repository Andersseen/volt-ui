import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SelectSeparatorDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/** Hidden from assistive technology (ARIA allows no `separator` inside a `listbox`). */
@Component({
  selector: 'volt-select-separator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [SelectSeparatorDirective],
  host: {
    '[class]': 'classes()',
  },
  template: ``,
})
export class VoltSelectSeparator {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('block -mx-1 my-1 h-px bg-muted', this.class())
  );
}
