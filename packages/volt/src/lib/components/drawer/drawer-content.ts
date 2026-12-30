import { Directive, input } from '@angular/core';
import { NgpDialog } from 'ng-primitives/dialog';
import { wrapAltTab } from '../../modal-tab-wrap';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../theme/theme-scope';

export type DrawerSide = 'left' | 'right' | 'top' | 'bottom';

@Directive({
  selector: '[voltDrawerContent]',
  hostDirectives: [
    {
      directive: NgpDialog,
      inputs: ['ngpDialogRole: role', 'ngpDialogModal: modal'],
    },
    VoltThemeInherit,
  ],
  host: {
    '[class]': 'computedClass()',
    '(focusin)': 'revealFocused($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class VoltDrawerContent {
  readonly side = input<DrawerSide>('right');
  readonly class = input<string>('');

  protected computedClass = injectHostClasses(() => {
    // ng-primitives drives the open/close lifecycle with `data-enter` / `data-exit`
    // and keeps the element mounted until the exit animation finishes. It never sets
    // `data-state`, so keying animations off that attribute leaves them dead.
    const baseStyles =
      'fixed z-50 overflow-y-auto overscroll-contain scroll-py-4 bg-popover text-popover-foreground shadow-xl animate-in data-[exit]:animate-out duration-300 ease-out';

    const sideStyles: Record<DrawerSide, string> = {
      left: 'inset-y-0 left-0 h-full w-[300px] max-w-[85vw] border-r-(length:--border-width) border-border slide-in-from-left data-[exit]:slide-out-to-left',
      right:
        'inset-y-0 right-0 h-full w-[300px] max-w-[85vw] border-l-(length:--border-width) border-border slide-in-from-right data-[exit]:slide-out-to-right',
      top: 'inset-x-0 top-0 w-full h-[300px] max-h-[85vh] border-b-(length:--border-width) border-border slide-in-from-top data-[exit]:slide-out-to-top',
      bottom:
        'inset-x-0 bottom-0 w-full h-[300px] max-h-[85vh] border-t-(length:--border-width) border-border slide-in-from-bottom data-[exit]:slide-out-to-bottom',
    };

    return cn(baseStyles, sideStyles[this.side()], this.class());
  });

  protected readonly onKeydown = wrapAltTab;

  /**
   * The panel scrolls when its content is taller than the screen, and ng-primitives' focus trap
   * moves focus with `preventScroll` when Tab wraps from the last control to the first: without
   * this the focused control can sit outside the visible part of the panel. `nearest` is a no-op
   * for a control already in view and honours the panel's `scroll-padding`.
   */
  protected revealFocused(event: FocusEvent): void {
    const target = event.target;
    if (target instanceof HTMLElement && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
}
