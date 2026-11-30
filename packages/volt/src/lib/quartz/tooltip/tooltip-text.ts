import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  signal,
  type TemplateRef,
  viewChild,
} from '@angular/core';
import { VoltTooltipContent } from './tooltip-content';

/**
 * Holds the templates `VoltTooltip` hands to Quartz. Created detached; not part of the public API.
 *
 * - `text`: a plain-text `voltTooltip`. Quartz draws a string tooltip as its own unstyled `div`, so
 *   Volt renders the text in its own surface instead.
 * - `wrapped`: a consumer template. Quartz renders a template with its own context (`arrow`,
 *   `placement`); this renders the consumer's template with `context` as `$implicit` as well — as a
 *   signal, like the ng-primitives backend, so the same template (`let-label`, `{{ label() }}`) works
 *   with both engines.
 */
@Component({
  selector: 'volt-tooltip-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, VoltTooltipContent],
  template: `
    <ng-template #text
      ><volt-tooltip-content>{{ value() }}</volt-tooltip-content></ng-template
    >
    <ng-template #wrapped let-arrow="arrow" let-placement="placement">
      <ng-container
        [ngTemplateOutlet]="content()"
        [ngTemplateOutletContext]="{ $implicit: context, arrow, placement }"
      />
    </ng-template>
  `,
})
export class VoltTooltipText {
  readonly value = signal('');
  readonly content = signal<TemplateRef<unknown> | null>(null);
  readonly context = signal<unknown>(undefined);
  readonly template = viewChild.required<TemplateRef<unknown>>('text');
  readonly wrapped = viewChild.required<TemplateRef<unknown>>('wrapped');
}
