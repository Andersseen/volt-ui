import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltCard, VoltNativeButton } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { STARTERS } from '../../lib/starters-metadata';

/** The application starters: two complete screens assembled from the catalog. */
@Component({
  selector: 'app-starters-index-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VoltCard, VoltNativeButton],
  template: `
    <div class="mx-auto w-full max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('starters.title') }}</h1>
        <p class="mt-2 max-w-2xl text-lg text-muted-foreground">{{ t('starters.lede') }}</p>
      </div>
      <ul class="grid gap-4 md:grid-cols-2">
        @for (starter of starters; track starter.slug) {
          <li>
            <volt-card class="flex h-full flex-col gap-3 p-6">
              <h2 class="text-xl font-semibold">{{ t(starter.labelKey) }}</h2>
              <p class="flex-1 text-sm text-muted-foreground">{{ t(starter.taglineKey) }}</p>
              <a
                voltButton
                variant="outline"
                class="self-start"
                [routerLink]="path(starter.path)"
                >{{ t('starters.open', { name: t(starter.labelKey) }) }}</a
              >
            </volt-card>
          </li>
        }
      </ul>
    </div>
  `,
})
export default class StartersIndexPage {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;
  protected readonly starters = STARTERS;
}
