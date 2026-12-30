import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { VoltButton } from 'volt';
import { Prose } from '@shared/components/prose';
import { injectAppI18n } from '@shared/i18n/i18n';
import { copyCommandFor, packageInstalls } from '@shared/lib/install-commands';
import { BackendStore } from '@shared/services/backend-choice';
import { InstallCommand } from './install-command';

/**
 * The two ways to get Volt UI, in the order the site recommends them: the npm package, then the CLI
 * copy. Both commands are for the headless backend the visitor picked.
 */
@Component({
  selector: 'app-hero-install',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InstallCommand, Prose, VoltButton],
  host: { class: 'block' },
  template: `
    <p class="mb-2 text-sm font-medium">{{ t('landing.hero.installPackage') }}</p>
    <app-install-command [command]="newest().command" data-testid="hero-package" />
    @if (older(); as major) {
      <p class="mt-2 text-xs text-muted-foreground">
        <app-prose [text]="t('landing.hero.installOlder', { major })" />
      </p>
    }

    <p class="mt-5 mb-2 text-sm text-muted-foreground">{{ t('landing.hero.installCopy') }}</p>
    <app-install-command [command]="copyCommand()" data-testid="hero-copy" />

    <!--
      The visitor's backend choice persists across visits, so the hero says which one these commands
      are for, and offers the recommended setup back when it is not the default.
    -->
    <p class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span data-testid="hero-backend">{{
        backend() === 'quartz' ? t('landing.hero.backendQuartz') : t('landing.hero.backendDefault')
      }}</span>
      @if (backend() === 'quartz') {
        <volt-button variant="link" size="sm" class="h-auto p-0 text-xs" (click)="useDefault()">
          {{ t('landing.hero.useDefault') }}
        </volt-button>
      }
    </p>
  `,
})
export class HeroInstall {
  protected readonly t = injectAppI18n().t;
  private readonly backends = inject(BackendStore);
  protected readonly backend = this.backends.backend;

  private readonly installs = computed(() => packageInstalls(this.backend()));
  protected readonly newest = computed(() => this.installs()[0]);
  /** The other supported Angular major, whose command differs only in the CDK's version. */
  protected readonly older = computed(() => {
    const [, previous] = this.installs();
    return previous ? String(parseInt(previous.angular, 10)) : null;
  });
  protected readonly copyCommand = computed(() => copyCommandFor(this.backend()));

  protected useDefault(): void {
    this.backends.set('ng-primitives');
  }
}
