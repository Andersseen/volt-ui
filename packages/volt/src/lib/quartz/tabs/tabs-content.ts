import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TabPanelDirective } from '@quartz-headless/primitives';
import { replaceQuartzIds } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';

/* Quartz Headless backend for `volt-tabs-content`; same public contract as the ng-primitives one. */
@Component({
  selector: 'volt-tabs-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-state]': "panel.selected() ? 'active' : 'inactive'",
  },
  hostDirectives: [
    {
      directive: TabPanelDirective,
      inputs: ['qzTabPanel: value'],
    },
  ],
  template: ` <ng-content /> `,
})
export class VoltTabsContent {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'block mt-2 ring-offset-background focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) data-[state=inactive]:hidden',
      this.class()
    )
  );

  readonly value = input.required<string>();
  protected readonly panel = inject(TabPanelDirective, { self: true });

  constructor() {
    replaceQuartzIds(this.panel, { id: injectVoltId('volt-tabs-panel') });
  }
}
