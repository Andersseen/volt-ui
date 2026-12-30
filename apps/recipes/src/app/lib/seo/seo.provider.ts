import {
  type EnvironmentProviders,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  inject,
} from '@angular/core';
import {
  type ActivatedRouteSnapshot,
  NavigationEnd,
  NavigationError,
  Router,
} from '@angular/router';
import { filter } from 'rxjs';
import { injectAppI18n, LOCALES } from '@shared/i18n/i18n';
import { plainText } from '@shared/seo/paths';
import { SeoService } from '@shared/seo/seo.service';
import { STARTERS, STARTERS_PATH } from '../starters-metadata';
import {
  KIND_TITLE_KEY,
  entryForPath,
  listingPath,
  type CatalogEntry,
  type CatalogKind,
} from '../catalog';
import { breadcrumbJsonLd, homeJsonLd, type JsonLd } from './json-ld';
import type { DocPage } from './docs-pages';
import { DOC_PAGES_DATA, docEntry, seoEntryFor, type SeoEntry } from './seo-catalog';
import { absoluteUrl, barePath, entryImage, localeOfPath, localizedPath, SITE_NAME } from '../site';

/**
 * Keeps the search metadata in step with the router: after every navigation, the page's title,
 * description, social tags and structured data are rewritten for the page now on screen, in its
 * language, on the Recipes origin. Everything is derived from the URL and the catalog.
 *
 * `@etyma/analog` owns `<html lang>`, the canonical link and `hreflang` (see `app.config.ts`).
 */
export function provideSeo(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      const router = inject(Router);
      const seo = inject(SeoService);
      const { t } = injectAppI18n();

      const keepOutOfIndex = (url: string, missing = false) => {
        const path = url.split(/[?#]/)[0];
        const locale = localeOfPath(path);
        seo.apply({
          // `**` is `[...not-found].page.ts`; the other uncatalogued pages exist (`/preview/…`).
          title: missing ? titled(t('notFound.title')) : SITE_NAME,
          description: missing ? t('notFound.body') : homeDescription(t),
          url: absoluteUrl(localizedPath(barePath(path), locale)),
          locale,
          locales: LOCALES,
          imageAlt: homeTitle(t),
          robots: 'noindex, follow',
        });
      };

      // A page that could not load. (A path no page claims ends in `[...not-found].page.ts`, below.)
      router.events
        .pipe(filter((event): event is NavigationError => event instanceof NavigationError))
        .subscribe(event => {
          keepOutOfIndex(event.url);
        });

      router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(event => {
          const path = event.urlAfterRedirects.split(/[?#]/)[0];
          const locale = localeOfPath(path);
          const bare = barePath(path);
          const entry = seoEntryFor(bare) ?? guideFor(bare, router.routerState.snapshot.root);

          if (!entry) {
            keepOutOfIndex(event.urlAfterRedirects, isMissing(router.routerState.snapshot.root));
            return;
          }

          const { title, description } = describe(entry, t, locale);
          seo.apply({
            title,
            description,
            url: absoluteUrl(localizedPath(bare, locale)),
            locale,
            locales: LOCALES,
            imageAlt: entry.kind === 'entry' ? title : homeTitle(t),
            ...(entry.kind === 'entry' && { image: entryImage(entry.id) }),
            jsonLd: structuredData(entry, locale, t),
          });
        });
    }),
  ]);
}

/** Whether the page on screen is the one for URLs no page claims. */
function isMissing(root: ActivatedRouteSnapshot): boolean {
  // The page component sits in a child of the `**` route, so the whole chain is read.
  let route: ActivatedRouteSnapshot | null = root;
  while (route && route.routeConfig?.path !== '**') route = route.firstChild;
  return route !== null;
}

/** The guide at `path`, from the pages the documentation region put in its route data. */
function guideFor(path: string, root: ActivatedRouteSnapshot): SeoEntry | undefined {
  let route = root;
  while (route.firstChild) route = route.firstChild;
  const pages = route.data[DOC_PAGES_DATA] as readonly DocPage[] | undefined;
  const page = pages?.find(candidate => candidate.path === path);
  return page && docEntry(page);
}

type T = ReturnType<typeof injectAppI18n>['t'];

/** What the site publishes, for a search result. */
function homeDescription(t: T): string {
  return t('seo.recipesHome.description');
}

/** Says "Angular" and what is on offer: the name alone says nothing to a searcher. */
function homeTitle(t: T): string {
  return t('seo.recipesHome.title');
}

function nameOf(entry: CatalogEntry, t: T): string {
  return t(entry.nameKey);
}

const titled = (name: string): string => `${name} — ${SITE_NAME}`;

function describe(entry: SeoEntry, t: T, locale: string): { title: string; description: string } {
  switch (entry.kind) {
    case 'doc': {
      const { slug, titles, descriptions } = entry.page;
      return {
        title: titled(titles[locale] ?? titles['en'] ?? slug),
        description: descriptions[locale] ?? descriptions['en'] ?? homeDescription(t),
      };
    }
    case 'home':
      return { title: homeTitle(t), description: homeDescription(t) };
    case 'starters':
      return { title: t('seo.starters.title'), description: t('seo.starters.description') };
    case 'starter': {
      const starter = STARTERS.find(candidate => candidate.slug === entry.slug);
      const name = starter ? t(starter.labelKey) : entry.slug;
      return {
        title: t('seo.starter.title', { name }),
        description: t('seo.starter.description', { name }),
      };
    }
    case 'listing':
      switch (entry.section) {
        case 'blocks':
          return {
            title: t('seo.blocks.title'),
            description: plainText(t('seo.blocks.description')),
          };
        case 'layouts':
          return { title: t('seo.layouts.title'), description: t('seo.layouts.description') };
        case 'patterns':
          return { title: t('seo.patterns.title'), description: t('seo.patterns.description') };
      }
    // falls through: the switch above is exhaustive
    case 'entry': {
      const catalogEntry = entryForPath(entry.path);
      const name = catalogEntry ? nameOf(catalogEntry, t) : '';
      const kind = catalogEntry?.kind;
      return {
        title: t(`seo.${singular(kind)}.title`, { name }),
        description: t(`seo.${singular(kind)}.description`, { name }),
      };
    }
  }
}

function singular(kind: CatalogKind | undefined): 'block' | 'layout' | 'recipe' {
  return kind === 'blocks' ? 'block' : kind === 'layouts' ? 'layout' : 'recipe';
}

function structuredData(entry: SeoEntry, locale: string, t: T): JsonLd[] {
  if (entry.kind === 'home') return homeJsonLd(homeDescription(t));
  if (entry.kind === 'doc') {
    const { slug, titles } = entry.page;
    return [
      breadcrumbJsonLd(
        [
          { name: SITE_NAME, path: localizedPath('/', locale) },
          { name: t('nav.docs'), path: localizedPath('/docs', locale) },
          {
            name: titles[locale] ?? titles['en'] ?? slug,
            path: localizedPath(entry.path, locale),
          },
        ],
        absoluteUrl
      ),
    ];
  }
  if (entry.kind === 'starter') {
    const starter = STARTERS.find(candidate => candidate.slug === entry.slug);
    return [
      breadcrumbJsonLd(
        [
          { name: SITE_NAME, path: localizedPath('/', locale) },
          { name: t('starters.title'), path: localizedPath(STARTERS_PATH, locale) },
          {
            name: starter ? t(starter.labelKey) : entry.slug,
            path: localizedPath(entry.path, locale),
          },
        ],
        absoluteUrl
      ),
    ];
  }
  if (entry.kind !== 'entry') return [];

  const catalogEntry = entryForPath(entry.path);
  if (!catalogEntry) return [];

  const section = t(KIND_TITLE_KEY[catalogEntry.kind]);

  return [
    breadcrumbJsonLd(
      [
        { name: SITE_NAME, path: localizedPath('/', locale) },
        { name: section, path: localizedPath(listingPath(catalogEntry.kind), locale) },
        { name: nameOf(catalogEntry, t), path: localizedPath(entry.path, locale) },
      ],
      absoluteUrl
    ),
  ];
}
