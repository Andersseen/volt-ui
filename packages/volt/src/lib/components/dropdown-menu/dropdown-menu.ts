import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
} from '@angular/core';
import { injectMenuState, injectMenuTriggerState, NgpMenu } from 'ng-primitives/menu';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../theme/theme-scope';

@Component({
  selector: 'volt-dropdown-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [NgpMenu, VoltThemeInherit],
  host: {
    role: 'menu',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusIn($event)',
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltDropdownMenu {
  readonly class = input<string>('');

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The trigger that opened this menu, and the menu this one is a submenu of (none for a root). */
  private readonly trigger = injectMenuTriggerState({ optional: true });
  private readonly parentMenu = injectMenuState({ optional: true, skipSelf: true });
  /** Whether focus has entered this menu's items since it opened. */
  private entered = false;

  protected readonly classes = injectHostClasses(() =>
    cn(
      'fixed z-50 min-w-[8rem] overflow-hidden rounded-md border-(length:--border-width) border-border bg-popover p-1 text-popover-foreground shadow-md outline-hidden',
      this.class()
    )
  );

  /**
   * Opened from the keyboard, the menu-button pattern puts focus on the first item (Enter, Space,
   * ArrowDown) or the last (ArrowUp, ng-primitives' `openFocus`). ng-primitives' focus trap focuses
   * this panel, or the first natively tabbable element in it (a submenu trigger's button) before
   * roving focus has rendered the items' `tabindex`, and roving focus counts a submenu trigger's
   * button after its siblings; the item that should have focus, in document order, takes it on the
   * render that follows. Only the panel this trigger opened is searched, once per opening, from its
   * own focus event: no document query and no timer, so another menu (or anything else with
   * `role="menuitem"` on the page) can never receive it. A submenu focuses its own first item.
   */
  protected onFocusIn(event: FocusEvent): void {
    if (this.entered || this.parentMenu?.()) return;
    this.entered = true;
    const trigger = this.trigger?.();
    if (trigger?.openOrigin() !== 'keyboard') return;
    const last = trigger.openFocus?.() === 'last';
    const landed = event.target;
    afterNextRender(
      {
        // Only if focus is still where the trap put it: a key that already moved it wins, and a
        // close destroys this menu and cancels the hook.
        write: () => {
          if (this.element.ownerDocument.activeElement !== landed) return;
          const items = this.items();
          const target = last ? items[items.length - 1] : items[0];
          if (target && target !== landed && !target.contains(landed as Node)) target.focus();
        },
      },
      { injector: this.injector }
    );
  }

  private items(): HTMLElement[] {
    return Array.from(
      this.element.querySelectorAll<HTMLElement>(
        '[role^="menuitem"]:not([data-disabled]):not([aria-disabled="true"])'
      )
    );
  }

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
    const items = this.items();
    const target = first ? items[0] : items[items.length - 1];
    if (!target) return;
    event.preventDefault();
    target.focus();
  }
}
