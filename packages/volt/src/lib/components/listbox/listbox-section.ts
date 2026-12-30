import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpListboxSection } from 'ng-primitives/listbox';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-listbox-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpListboxSection],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltListboxSection {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('grid gap-1', this.class()));
}
