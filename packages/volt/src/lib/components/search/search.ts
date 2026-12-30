import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpSearch } from 'ng-primitives/search';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpSearch],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltSearch {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('relative block w-full', this.class()));
}
