import { Directive, input } from '@angular/core';
import { NgpDialogDescription } from 'ng-primitives/dialog';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Directive({
  selector: '[voltDialogDescription]',
  hostDirectives: [NgpDialogDescription],
  host: {
    '[class]': 'classes()',
  },
})
export class VoltDialogDescription {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('text-sm text-muted-foreground', this.class())
  );
}
