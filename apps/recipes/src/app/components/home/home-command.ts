import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CopyButton } from '@shared/components/copy-button';
import { Reveal } from '@shared/components/reveal';
import { injectAppI18n } from '@shared/i18n/i18n';
import { COMPOSITIONS } from '@shared/lib/compositions.generated';
import { VoltCard } from 'volt';
import { blockEntry, CATALOG, entriesOf } from '../../lib/catalog';
import { EntryPreview } from '../entry-preview';

/** The block the command installs, and the one shown beside it: the same id, so they cannot drift. */
export const BLOCK = blockEntry('service-steps');
export const WRITTEN = COMPOSITIONS.filter(composition => composition.id === BLOCK.id).flatMap(
  ({ folder, files }) => files.map(file => `src/app/${folder}/${file}`)
);

/** Counted off the catalog, so the line cannot promise what the site lacks. */
const COUNTS = {
  blocks: entriesOf('blocks').length,
  layouts: entriesOf('layouts').length,
  patterns: entriesOf('patterns').length,
  components: new Set(CATALOG.flatMap(entry => entry.atoms.map(atom => atom.name))).size,
};

/** What the site is for, shown and not counted: the command, the file it writes and the block itself. */
@Component({
  selector: 'app-home-command',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopyButton, EntryPreview, Reveal, VoltCard],
  template: `
    <section class="border-b border-border/60">
      <div
        class="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-14"
      >
        <div appReveal class="min-w-0">
          <h2 class="landing-display text-balance text-3xl font-bold sm:text-4xl">
            {{ t('recipes.home.commandTitle') }}
          </h2>
          <p class="mt-4 max-w-xl leading-7 text-muted-foreground">
            {{ t('recipes.home.commandBody') }}
          </p>

          <div
            class="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center rounded-lg border border-border bg-muted/50 p-3"
          >
            <code data-testid="home-command" class="min-w-0 flex-1 break-words font-mono text-sm">{{
              command
            }}</code>
            <app-copy-button [code]="command" [label]="t('ui.copy.command')" />
          </div>
          <p class="mt-4 text-sm text-muted-foreground">{{ t('recipes.home.commandWrites') }}</p>
          <ul class="mt-1 font-mono text-sm">
            @for (file of written; track file) {
              <li class="break-words">
                <span aria-hidden="true" class="text-primary">+</span> {{ file }}
              </li>
            }
          </ul>
          <p class="mt-8 text-sm text-muted-foreground" data-testid="home-counts">
            {{ t('recipes.home.catalogCounts', counts) }}
          </p>
        </div>

        <volt-card
          appReveal
          class="group relative min-w-0 overflow-hidden rounded-xl p-0 transition-colors focus-within:border-primary hover:border-primary motion-reduce:transition-none"
        >
          <div class="relative aspect-[4/3] overflow-hidden">
            <app-entry-preview class="absolute inset-0" [id]="block.id" [frame]="block.frame" />
          </div>
          <a
            class="block border-t border-border/70 bg-muted/40 px-4 py-3 font-mono text-xs text-muted-foreground after:absolute after:inset-0 group-hover:text-primary focus-visible:outline-none"
            [routerLink]="path(block.path)"
            >{{ block.id }}</a
          >
        </volt-card>
      </div>
    </section>
  `,
})
export class HomeCommand {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  protected readonly block = BLOCK;
  protected readonly command = `npx @voltui/cli composition add ${BLOCK.id} --mode=package --install`;
  protected readonly written = WRITTEN;
  protected readonly counts = COUNTS;
}
