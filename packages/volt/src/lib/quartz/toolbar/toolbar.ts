import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ToolbarDirective } from '@quartz-headless/primitives';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz Headless backend for `volt-toolbar`: same contract as the ng-primitives one. Quartz's
 * `ToolbarDirective` owns `role="toolbar"`, `aria-orientation` and the roving tabindex of the
 * `[voltToolbarButton]` items inside it (arrow keys by orientation, Home / End, mirrored in RTL,
 * disabled items skipped). Volt keeps the `data-orientation` hook and the classes.
 */
@Component({
  selector: 'volt-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: ToolbarDirective, inputs: ['orientation'] }],
  host: {
    '[class]': 'classes()',
    '[attr.data-orientation]': 'orientation()',
  },
  template: `<ng-content />`,
})
export class VoltToolbar {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex items-center gap-1 rounded-md border-(length:--border-width) border-input bg-background p-1 shadow-sm data-[orientation=vertical]:flex-col',
      this.class()
    )
  );

  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
}
