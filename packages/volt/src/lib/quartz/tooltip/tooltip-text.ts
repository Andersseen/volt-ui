import {
  ChangeDetectionStrategy,
  Component,
  signal,
  type TemplateRef,
  viewChild,
} from '@angular/core';
import { VoltTooltipContent } from './tooltip-content';

/**
 * Holds the template a plain-text `voltTooltip` renders: Quartz draws a string tooltip as its own
 * unstyled `div`, so Volt hands it this template instead and the text gets Volt's surface. Created
 * detached by `VoltTooltip`; not part of the public API.
 */
@Component({
  selector: 'volt-tooltip-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltTooltipContent],
  template: `<ng-template #text
    ><volt-tooltip-content>{{ value() }}</volt-tooltip-content></ng-template
  >`,
})
export class VoltTooltipText {
  readonly value = signal('');
  readonly template = viewChild.required<TemplateRef<unknown>>('text');
}
