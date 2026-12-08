import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgpMenu } from 'ng-primitives/menu';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../theme/theme-scope';

@Component({
  selector: 'volt-dropdown-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpMenu, VoltThemeInherit],
  host: {
    role: 'menu',
    '(keydown)': 'onKeydown($event)',
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDropdownMenu {
  readonly class = input<string>('');

  protected readonly classes = computed(() =>
    cn(
      'fixed z-50 min-w-[8rem] overflow-hidden rounded-md border-(length:--border-width) border-border bg-popover p-1 text-popover-foreground shadow-md outline-hidden',
      this.class()
    )
  );

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.stopPropagation();
      return;
    }
    // Opened with the pointer, focus is on the panel itself and ng-primitives' roving focus has no
    // item to move from: the first arrow key enters the list, as it does when an item has focus.
    if (event.target !== event.currentTarget) return;
    const first = event.key === 'ArrowDown' || event.key === 'Home';
    if (!first && event.key !== 'ArrowUp' && event.key !== 'End') return;
    const items = Array.from(
      (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
        '[role^="menuitem"]:not([data-disabled]):not([aria-disabled="true"])'
      )
    );
    const target = first ? items[0] : items[items.length - 1];
    if (!target) return;
    event.preventDefault();
    target.focus();
  }
}
