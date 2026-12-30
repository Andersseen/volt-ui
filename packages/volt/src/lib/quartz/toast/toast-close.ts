import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VOLT_TOAST_CONTEXT } from './toast-context';

@Component({
  selector: 'volt-toast-close',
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
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
    <span class="sr-only">Close</span>
  `,
})
export class VoltToastClose {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring cursor-pointer',
      this.class()
    )
  );

  readonly closeChange = output<void>();
  private readonly toast = inject(VOLT_TOAST_CONTEXT, { optional: true });

  protected close(): void {
    this.closeChange.emit();
    this.toast?.dismiss();
  }
}
