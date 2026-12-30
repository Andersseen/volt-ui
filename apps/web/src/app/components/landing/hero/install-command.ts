import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { MoveEnterDirective, MoveTapDirective } from 'angular-movement';
import { LmnCheckIcon, LmnCopyIcon, LmnTerminalIcon } from 'lumen-icons';
import { VoltButton, VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { TAP_PRESS } from '@shared/lib/motion';

/** The install command on a card, with a copy button that confirms for a moment. */
@Component({
  selector: 'app-install-command',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltButton,
    VoltCard,
    MoveEnterDirective,
    MoveTapDirective,
    LmnCheckIcon,
    LmnCopyIcon,
    LmnTerminalIcon,
  ],
  host: { class: 'block' },
  template: `
    <volt-card
      class="flex max-w-xl items-center gap-2 bg-background/70 p-2 pl-4 text-left shadow-xl shadow-black/5 backdrop-blur"
    >
      <lmn-terminal [size]="16" class="shrink-0 text-primary" />
      <!-- Wraps rather than truncates: on a phone an ellipsis hid the end of the command. -->
      <code class="min-w-0 flex-1 break-words font-mono text-xs sm:text-sm">{{ command() }}</code>
      <volt-button
        variant="ghost"
        size="icon"
        class="shrink-0"
        [moveWhileTap]="press"
        [aria-label]="copied() ? t('landing.hero.copied') : t('landing.hero.copyCommand')"
        (click)="copy()"
      >
        @if (copied()) {
          <lmn-check moveEnter="bounce-in" [size]="16" class="text-success" />
        } @else {
          <lmn-copy [size]="16" />
        }
      </volt-button>
    </volt-card>
    <span class="sr-only" role="status">{{ copied() ? t('landing.hero.copied') : '' }}</span>
  `,
})
export class InstallCommand {
  protected readonly t = injectAppI18n().t;
  readonly command = input.required<string>();
  protected readonly press = TAP_PRESS;
  readonly copied = signal(false);

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.command());
    this.copied.set(true);
    window.setTimeout(() => this.copied.set(false), 1800);
  }
}
