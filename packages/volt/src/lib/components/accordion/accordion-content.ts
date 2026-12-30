import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpAccordionContent } from 'ng-primitives/accordion';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-accordion-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
  hostDirectives: [NgpAccordionContent],
  template: `
    <div class="min-h-0">
      <div class="pb-4 pt-0">
        <ng-content />
      </div>
    </div>
  `,
})
export class VoltAccordionContent {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'grid grid-rows-[0fr] data-[open]:grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-in-out overflow-hidden text-sm w-full',
      this.class()
    )
  );
}
