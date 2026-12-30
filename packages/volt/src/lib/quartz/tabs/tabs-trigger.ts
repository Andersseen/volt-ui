import { ChangeDetectionStrategy, Component, inject, input, type OnInit } from '@angular/core';
import { TabDirective } from '@quartz-headless/primitives';
import { replaceQuartzIds } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltTabs } from './tabs';
import { injectVoltId } from '../../volt-ids';

/* Quartz Headless backend for `volt-tabs-trigger`; same public contract as the ng-primitives one. */
@Component({
  selector: 'volt-tabs-trigger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-state]': "tab.selected() ? 'active' : 'inactive'",
    '(click)': 'tabs.userSelected(value())',
    '(keydown.enter)': '$event.preventDefault(); host.click()',
    '(keydown.space)': '$event.preventDefault(); host.click()',
  },
  hostDirectives: [
    {
      directive: TabDirective,
      inputs: ['qzTab: value'],
    },
  ],
  template: ` <ng-content /> `,
})
export class VoltTabsTrigger implements OnInit {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-inset-sm py-item-y text-sm font-medium ring-offset-background transition-all focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) disabled:pointer-events-none disabled:opacity-50 cursor-pointer data-[state=active]:border data-[state=active]:border-input data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm',
      this.class()
    )
  );

  readonly value = input.required<string>();
  protected readonly tab = inject(TabDirective, { self: true });
  protected readonly tabs = inject(VoltTabs);
  protected readonly host = this.tab.element();

  constructor() {
    replaceQuartzIds(this.tab, { id: injectVoltId('volt-tabs-trigger') });
  }

  /* Runs after Quartz registered the tab (its `ngOnInit` is first): a returning tab is selected again. */
  ngOnInit(): void {
    this.tabs.tabRegistered();
  }
}
