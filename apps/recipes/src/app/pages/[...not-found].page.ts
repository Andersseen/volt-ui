import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { notFoundPage } from '@etyma/analog';
import { LmnSearchIcon } from 'lumen-icons';
import { VoltInput, VoltNativeButton, VoltSearch } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { CatalogCard } from '../components/catalog-card';
import type { BlockSlug } from '../lib/blocks-metadata';
import { blockEntry } from '../lib/catalog';

/** `notFoundPage` makes the server answer 404 and leaves canonical and hreflang out of the head. */
export const routeMeta: RouteMeta = { canActivate: [notFoundPage] };

const FEATURED: readonly BlockSlug[] = ['hero-product', 'pricing', 'dashboard'];

/**
 * The answer to a URL no page claims, a mistyped entry name included. Whoever lands here was
 * looking for something in the catalog, so it leads with the same search the catalog has.
 */
@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CatalogCard, LmnSearchIcon, VoltInput, VoltNativeButton, VoltSearch],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <p class="font-mono text-sm text-primary">404</p>
      <h1 class="landing-display mt-4 text-balance text-4xl font-bold sm:text-6xl">
        {{ t('notFound.title') }}
      </h1>
      <p class="mt-5 text-lg text-muted-foreground">{{ t('notFound.body') }}</p>

      <form
        role="search"
        class="mt-9 flex max-w-xl flex-col gap-3 sm:flex-row"
        (submit)="search($event)"
      >
        <volt-search class="relative flex-1">
          <lmn-search
            [size]="16"
            class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <volt-input
            type="search"
            class="h-11 pl-9"
            [(value)]="query"
            [placeholder]="t('recipes.browser.searchPlaceholder')"
            [aria-label]="t('recipes.browser.searchLabel')"
          />
        </volt-search>
        <button voltButton type="submit" size="lg">{{ t('notFound.search') }}</button>
      </form>

      <h2 class="mt-16 text-2xl font-semibold tracking-tight">{{ t('notFound.startFrom') }}</h2>
      <div class="mt-6 grid gap-6 md:grid-cols-3">
        @for (entry of featured; track entry.id) {
          <app-catalog-card [entry]="entry" eager />
        }
      </div>
      <a voltButton variant="outline" size="lg" class="mt-10" [routerLink]="path('/blocks')">
        {{ t('gallery.blocks.browse') }}
      </a>
    </section>
  `,
})
export default class NotFoundPage {
  private readonly router = inject(Router);
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;
  protected readonly featured = FEATURED.map(slug => blockEntry(slug));
  protected readonly query = signal('');

  protected search(event: Event): void {
    event.preventDefault();
    const q = this.query().trim();
    void this.router.navigate([this.path('/blocks')], { queryParams: q ? { q } : {} });
  }
}
