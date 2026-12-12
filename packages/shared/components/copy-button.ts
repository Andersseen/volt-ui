import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LmnCheckIcon, LmnCopyIcon } from 'lumen-icons';
import { VoltNativeButton } from 'volt';
import { injectAppI18n } from '../i18n/i18n';

@Component({
  selector: 'app-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, VoltNativeButton, LmnCheckIcon, LmnCopyIcon],
  template: `
    <button
      voltButton
      variant="outline"
      size="sm"
      type="button"
      (click)="copyToClipboard()"
      class="gap-1.5 text-muted-foreground"
      [class.border-success]="copied()"
      [class.bg-success]="copied()"
      [class.text-success-foreground]="copied()"
    >
      @if (copied()) {
        <lmn-check [size]="14" />
        <span>{{ t('ui.copy.copied') }}</span>
      } @else {
        <lmn-copy [size]="14" />
        <span>{{ label() || t('ui.copy.code') }}</span>
      }
    </button>
    <!-- 4.1.3: the button's own text change is not reliably read, so the result is also said here. -->
    <span class="sr-only" role="status">{{ copied() ? t('ui.copy.copied') : '' }}</span>
  `,
})
export class CopyButton {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly code = input.required<string>();
  /**
   * What the button copies, when "Copy code" is ambiguous: a page with a command and a source both
   * labelled "Copy code" left the visitor guessing which one reached the clipboard.
   */
  readonly label = input<string>('');
  readonly copied = signal(false);

  async copyToClipboard() {
    try {
      await navigator.clipboard.writeText(this.code());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }
}
