import { afterNextRender, Directive, ElementRef, inject, input } from '@angular/core';
import { VoltThemeInherit } from '../../components/theme/theme-scope';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_DIALOG_INSTANCE } from './dialog-service';

/*
 * Quartz-entry dialog surface: the same classes as the ng-primitives one, with `data-exit` while the
 * dialog closes so the exit animation runs. The dialog role, `aria-modal` and accessible name are on
 * Quartz's panel around it (see `VoltDialogService`).
 */
@Directive({
  selector: '[voltDialogContent]',
  hostDirectives: [VoltThemeInherit],
  host: {
    'data-volt-dialog-content': '',
    '[class]': 'computedClass()',
    '[attr.data-exit]': "dialog?.exiting() ? '' : null",
    // The role belongs to Quartz's panel; a static `role="alertdialog"` written here moves there.
    '[attr.role]': 'null',
  },
})
export class VoltDialogContent {
  readonly class = input<string>('');
  /** The dialog role; set it per dialog with `VoltDialogService.open({ role })` or `voltDialogRoot`. */
  readonly role = input<'dialog' | 'alertdialog' | undefined>(undefined);
  /** Always modal with Quartz (the rest of the page is inert). */
  readonly modal = input<boolean>(true);

  protected readonly dialog = inject(VOLT_DIALOG_INSTANCE, { optional: true });

  protected computedClass = injectHostClasses(() =>
    cn(
      'fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border-(length:--border-width) border-border bg-popover text-popover-foreground p-card shadow-xl duration-200 ease-out animate-in fade-in-0 zoom-in-95 data-[exit]:animate-out data-[exit]:fade-out-0 data-[exit]:zoom-out-95',
      this.class()
    )
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender({
      write: () => {
        const role = this.role();
        const panel = host.closest('[aria-modal]');
        if (role && panel) panel.setAttribute('role', role);
      },
    });
    // Quartz focuses the first tabbable element when the dialog opens; this only overrides that
    // default when the dialog asked for a specific element.
    const selector = this.dialog?.initialFocus;
    if (selector) {
      afterNextRender({
        write: () => host.querySelector<HTMLElement>(selector)?.focus(),
      });
    }
  }
}
