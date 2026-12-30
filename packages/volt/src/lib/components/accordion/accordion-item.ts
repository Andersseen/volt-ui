import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpAccordionItem, provideAccordionItemState } from 'ng-primitives/accordion';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-accordion-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  providers: [provideAccordionItemState()],
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: NgpAccordionItem,
      inputs: ['ngpAccordionItemValue: value'],
    },
  ],
  template: ` <ng-content /> `,
})
export class VoltAccordionItem {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('border-b-(length:--volt-divider-width) border-border/50', this.class())
  );

  readonly value = input.required<string>();
}
