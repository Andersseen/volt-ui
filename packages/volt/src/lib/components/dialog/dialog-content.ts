import { afterNextRender, Directive, ElementRef, inject, input } from '@angular/core';
import { injectDialogRef, NgpDialog } from 'ng-primitives/dialog';
import { wrapAltTab } from '../../modal-tab-wrap';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltThemeInherit } from '../theme/theme-scope';

@Directive({
  selector: '[voltDialogContent]',
  hostDirectives: [
    {
      directive: NgpDialog,
      inputs: ['ngpDialogRole: role', 'ngpDialogModal: modal'],
    },
    VoltThemeInherit,
  ],
  host: {
    '[class]': 'computedClass()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class VoltDialogContent {
  readonly class = input<string>('');

  protected computedClass = injectHostClasses(() =>
    cn(
      // Keyed off ng-primitives' `data-exit`; it never sets `data-state`.
      'fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border-(length:--border-width) border-border bg-popover text-popover-foreground p-card shadow-xl duration-200 ease-out animate-in fade-in-0 zoom-in-95 data-[exit]:animate-out data-[exit]:fade-out-0 data-[exit]:zoom-out-95',
      this.class()
    )
  );

  protected readonly onKeydown = wrapAltTab;

  constructor() {
    // A role passed per dialog to VoltDialogService.open() or voltDialogRoot reaches NgpDialog
    // through its own config injector (ng-primitives >= 0.12x reads it as the `role` input's
    // default), so only Volt-specific options are applied here.
    const config = injectDialogRef().config as { initialFocus?: string };

    // The focus trap moves focus to the first tabbable element in its own `afterNextRender`,
    // registered before this constructor runs. This hook runs after it and only overrides the
    // default when the dialog asked for a specific element.
    const selector = config.initialFocus;
    if (selector) {
      const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
      afterNextRender({
        write: () => host.querySelector<HTMLElement>(selector)?.focus(),
      });
    }
  }
}
