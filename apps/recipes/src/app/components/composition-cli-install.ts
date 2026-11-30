import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AvailabilityNote } from '@shared/components/availability-note';
import { CopyButton } from '@shared/components/copy-button';
import { Prose } from '@shared/components/prose';
import { injectAppI18n } from '@shared/i18n/i18n';
import { DistributionModeStore } from '@shared/services/distribution-mode';

/**
 * "Install with the CLI": the one command that installs a composition (or a starter) with every
 * file it ships and, in CLI-copy mode, the components it imports — in the distribution mode the
 * visitor picked. The manual source below it stays available.
 *
 * The command needs a CLI version npm may not serve yet, so the availability note sits next to it;
 * it disappears once npm's latest has the capability.
 */
@Component({
  selector: 'app-composition-cli-install',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvailabilityNote, CopyButton, Prose],
  template: `
    <section class="space-y-3" [attr.aria-labelledby]="headingId()">
      <h2 [id]="headingId()" class="text-lg font-semibold">{{ t('gallery.cli.title') }}</h2>
      <app-availability-note [capabilities]="[capability()]" />
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="t('gallery.cli.id', { id: id() })"
      />
      <div class="flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-3">
        <code class="min-w-0 flex-1 overflow-x-auto font-mono text-sm text-foreground">{{
          command()
        }}</code>
        <app-copy-button [code]="command()" />
      </div>
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="t('gallery.cli.destination')"
      />
      <app-prose
        class="block text-sm text-muted-foreground"
        [text]="t('gallery.cli.track', { diff: diffCommand() })"
      />
    </section>
  `,
})
export class CompositionCliInstall {
  protected readonly t = injectAppI18n().t;
  private readonly mode = inject(DistributionModeStore).mode;

  /** Catalog id: `blocks/hero`, `recipes/settings-form`, `starters/admin`. */
  readonly id = input.required<string>();

  private readonly isStarter = computed(() => this.id().startsWith('starters/'));
  protected readonly capability = computed(() =>
    this.isStarter() ? 'cli.starter' : 'cli.composition'
  );
  protected readonly headingId = computed(() => `cli-install-${this.id().replace('/', '-')}`);

  private readonly target = computed(() =>
    this.isStarter() ? `starter ${this.id().split('/')[1]}` : `composition ${this.id()}`
  );

  protected readonly command = computed(
    () => `npx @voltui/cli ${this.target().replace(' ', ' add ')} --mode=${this.mode()}`
  );

  protected readonly diffCommand = computed(() => `volt ${this.target().replace(' ', ' diff ')}`);
}
