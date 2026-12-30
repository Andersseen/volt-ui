import { Directive, input } from '@angular/core';
import { NgpDialogDescription } from 'ng-primitives/dialog';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Directive({
  selector: '[voltDrawerDescription]',
  hostDirectives: [NgpDialogDescription],
  host: {
    '[class]': 'classes()',
  },
})
export class VoltDrawerDescription {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('text-sm text-muted-foreground', this.class())
  );
}
