import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgpAccordionTrigger } from 'ng-primitives/accordion';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-accordion-trigger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgpAccordionTrigger],
  host: {
    '[class]': 'classes()',
  },
  template: `
    <button
      ngpAccordionTrigger
      type="button"
      class="group flex w-full flex-1 items-center justify-between py-inset-md font-medium text-left transition-all hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width)"
    >
      <ng-content />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="h-4 w-4 shrink-0 transition-transform duration-200 group-data-[open]:rotate-180"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  `,
})
export class VoltAccordionTrigger {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('block w-full', this.class()));
}
