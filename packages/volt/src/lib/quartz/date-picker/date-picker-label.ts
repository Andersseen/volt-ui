import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry month label. The text is the consumer's (any format, any language: it is projected),
 * so Quartz's `CalendarMonthLabelDirective`, which replaces its host's content with its own
 * formatting, is not applied; the live region is the same.
 */
@Component({
  selector: 'volt-date-picker-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'id() || null',
    '[attr.aria-live]': 'ariaLive()',
  },
  template: `<ng-content />`,
})
export class VoltDatePickerLabel {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('text-sm font-medium', this.class()));

  readonly id = input<string>();
  readonly ariaLive = input<string>('polite', { alias: 'aria-live' });
}
