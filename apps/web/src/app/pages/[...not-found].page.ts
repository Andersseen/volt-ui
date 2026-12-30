import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { notFoundPage } from '@etyma/analog';
import { VoltNativeButton } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

/** `notFoundPage` makes the server answer 404 and leaves canonical and hreflang out of the head. */
export const routeMeta: RouteMeta = { canActivate: [notFoundPage] };

/** The answer to a URL no page claims, in the language of its prefix. */
@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VoltNativeButton],
  template: `
    <section
      class="mx-auto flex min-h-[70svh] max-w-2xl flex-col justify-center px-4 py-20 sm:px-6"
    >
      <p class="font-mono text-sm text-primary">404</p>
      <h1 class="landing-display mt-4 text-balance text-4xl font-bold sm:text-6xl">
        {{ t('notFound.title') }}
      </h1>
      <p class="mt-5 text-lg text-muted-foreground">{{ t('notFound.body') }}</p>
      <div class="mt-9 flex flex-col gap-3 sm:flex-row">
        <a voltButton size="lg" [routerLink]="path('/docs/components')">
          {{ t('nav.components') }}
        </a>
        <a voltButton size="lg" variant="outline" [routerLink]="path('/docs/quickstart')">
          {{ t('guide.quickstart') }}
        </a>
        <a voltButton size="lg" variant="ghost" [routerLink]="path('/')">{{ t('nav.home') }}</a>
      </div>
    </section>
  `,
})
export default class NotFoundPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;
}
