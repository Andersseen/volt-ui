import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltDialogRef } from '../dialog/dialog-service';

@Component({
  selector: 'volt-drawer-close',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    role: 'button',
    tabindex: '0',
    '(click)': 'close()',
    // Cancel the default action: closing moves focus to the opener, which Enter would activate.
    '(keydown.enter)': 'close(); $event.preventDefault()',
    '(keydown.space)': 'close(); $event.preventDefault()',
  },
  template: `
    <ng-content />
    <span class="sr-only">{{ label() }}</span>
  `,
})
export class VoltDrawerClose {
  readonly class = input<string>('');
  /** Accessible name for the icon-only button. Pass a translated string on a localized site. */
  readonly label = input('Close');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex h-control-sm w-control-sm items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring cursor-pointer',
      this.class()
    )
  );

  private readonly dialogRef = inject(VoltDialogRef);

  close(): void {
    void this.dialogRef.close();
  }
}
