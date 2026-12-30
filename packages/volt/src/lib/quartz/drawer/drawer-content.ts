import { afterNextRender, Directive, ElementRef, inject, input } from '@angular/core';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from '../dialog/dialog-service';

export type DrawerSide = 'left' | 'right' | 'top' | 'bottom';

/*
 * Quartz-entry drawer surface: the same classes and physical sides as the ng-primitives one, with
 * `data-exit` while it closes. The dialog role, `aria-modal` and accessible name are on Quartz's
 * panel around it; the panel also gets the physical `data-side` here, since the side is the
 * content's to choose and Quartz needs it before the content exists.
 */
@Directive({
  selector: '[voltDrawerContent]',
  hostDirectives: [VoltThemeInherit],
  host: {
    'data-volt-dialog-content': '',
    '[class]': 'computedClass()',
    '[attr.data-exit]': "dialog?.exiting() ? '' : null",
    '[attr.role]': 'null',
    '(focusin)': 'revealFocused($event)',
  },
})
export class VoltDrawerContent {
  readonly side = input<DrawerSide>('right');
  readonly class = input<string>('');
  /** The dialog role; set it per drawer with `VoltDialogService.open({ role })`. */
  readonly role = input<'dialog' | 'alertdialog' | undefined>(undefined);
  /** Always modal with Quartz (the rest of the page is inert). */
  readonly modal = input<boolean>(true);

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected computedClass = injectHostClasses(() => {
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

  /**
   * The panel scrolls when its content is taller than the screen. A control reached from the
   * keyboard while only partly visible is not scrolled into view by the browser, and Quartz's focus
   * trap does not do it either. `nearest` is a no-op for a control already in view and honours the
   * panel's `scroll-padding`. Same behaviour as the ng-primitives drawer.
   */
  protected revealFocused(event: FocusEvent): void {
    const target = event.target;
    if (target instanceof HTMLElement && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender({
      write: () => {
        const panel = host.closest('[aria-modal]');
        if (!panel) return;
        panel.setAttribute('data-side', this.side());
        const role = this.role();
        if (role) panel.setAttribute('role', role);
      },
    });
    const selector = this.dialog?.initialFocus;
    if (selector) {
      afterNextRender({ write: () => host.querySelector<HTMLElement>(selector)?.focus() });
    }
  }
}
