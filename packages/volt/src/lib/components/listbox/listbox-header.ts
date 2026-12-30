import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpListboxHeader } from 'ng-primitives/listbox';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-listbox-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: NgpListboxHeader,
      inputs: ['id'],
    },
  ],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltListboxHeader {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('px-inset-xs py-item-y text-xs font-medium text-muted-foreground', this.class())
  );

  readonly id = input<string>();
}
