import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MoveEnterDirective, MoveTapDirective } from 'angular-movement';
import { LmnCheckIcon, LmnCopyIcon, LmnTerminalIcon } from 'lumen-icons';
import { VoltButton, VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { installCommandFor } from '@shared/lib/install-commands';
import { TAP_PRESS } from '@shared/lib/motion';
import { BackendStore } from '@shared/services/backend-choice';

/** The install command the hero advertises (default backend) and its copy button writes to the clipboard. */
export const INSTALL_COMMAND = installCommandFor('ng-primitives', 'copy');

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
      <code class="min-w-0 flex-1 truncate font-mono text-xs sm:text-sm">{{ shown() }}</code>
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
  /**
   * The command to show. Without one this is the hero's: the CLI copy command, for the headless
   * backend the visitor picked (`--base=quartz` is part of what they would run).
   */
  readonly command = input<string>('');
  private readonly backend = inject(BackendStore).backend;
  protected readonly shown = computed(
    () => this.command() || installCommandFor(this.backend(), 'copy')
  );
  protected readonly press = TAP_PRESS;
  readonly copied = signal(false);

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.shown());
    this.copied.set(true);
    window.setTimeout(() => this.copied.set(false), 1800);
  }
}
