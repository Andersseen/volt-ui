import { Directive, input } from '@angular/core';
import { NgpDialogTitle } from 'ng-primitives/dialog';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Directive({
  selector: '[voltDrawerTitle]',
  hostDirectives: [NgpDialogTitle],
  host: {
    '[class]': 'classes()',
  },
})
export class VoltDrawerTitle {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('text-lg font-semibold leading-none tracking-tight', this.class())
  );
}
