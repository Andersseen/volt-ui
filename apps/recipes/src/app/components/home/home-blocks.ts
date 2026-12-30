import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LmnArrowRightIcon, LmnFileIcon, LmnSparklesIcon, LmnZapIcon } from 'lumen-icons';
import { VoltNativeButton } from 'volt';
import { LandingSectionHeader } from '@shared/components/section-header';
import { Reveal } from '@shared/components/reveal';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { MOTION } from '@shared/lib/motion';
import type { BlockSlug } from '../../lib/blocks-metadata';
import { blockEntry } from '../../lib/catalog';
import { CatalogCard } from '../catalog-card';

interface BlockPromise {
  readonly icon: 'file' | 'zap' | 'sparkles';
  readonly titleKey: PlainTranslationKey;
  readonly bodyKey: PlainTranslationKey;
}

const PROMISES: readonly BlockPromise[] = [
  { icon: 'file', titleKey: 'gallery.blocks.oneFile', bodyKey: 'gallery.blocks.oneFileBody' },
  { icon: 'zap', titleKey: 'gallery.blocks.noRuntime', bodyKey: 'gallery.blocks.noRuntimeBody' },
  {
    icon: 'sparkles',
    titleKey: 'gallery.blocks.themeAware',
    bodyKey: 'gallery.blocks.themeAwareBody',
  },
];

/**
 * The first blocks a visitor sees after the hero, picked by hand: full sections that look like nothing
 * else on the page. No thin bar (navigation, footer), which leaves its frame empty, and none of the
 * three on the hero's shelf. Two are large; the grid places the others beside them in pairs. The first
 * one has to move on its own, because the heading above it says so: Hero Rail changes picture every
 * few seconds while it is on screen (`EntryPreview` holds it still otherwise).
 */
export const FEATURED_BLOCKS = [
  { slug: 'hero-rail', large: true },
  { slug: 'light-threads', large: false },
  { slug: 'service-panels', large: false },
  { slug: 'feature-showcase', large: false },
  { slug: 'dashboard', large: true },
  { slug: 'contact-map', large: false },
] as const satisfies readonly { slug: BlockSlug; large: boolean }[];

/** Blocks: what every one of them promises, then a few of them, two large enough to read. */
@Component({
  selector: 'app-home-blocks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LmnArrowRightIcon,
    LmnFileIcon,
    LmnSparklesIcon,
    LmnZapIcon,
    VoltNativeButton,
    LandingSectionHeader,
    Reveal,
    CatalogCard,
  ],
  template: `
    <section class="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
      <app-landing-section-header
        [eyebrow]="t('gallery.blocks.title')"
        [title]="t('recipes.home.blocksTitle')"
        [lede]="t('gallery.blocks.lede')"
      />

      <ul class="mt-12 grid gap-8 sm:grid-cols-3">
        @for (promise of promises; track promise.titleKey; let i = $index) {
          <li [appReveal]="i * stagger" class="flex gap-4">
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              @switch (promise.icon) {
                @case ('file') {
                  <lmn-file [size]="20" />
                }
                @case ('zap') {
                  <lmn-zap [size]="20" />
                }
                @case ('sparkles') {
                  <lmn-sparkles [size]="20" />
                }
              }
            </span>
            <div>
              <h3 class="font-semibold">{{ t(promise.titleKey) }}</h3>
              <p class="mt-1 text-sm leading-6 text-muted-foreground">{{ t(promise.bodyKey) }}</p>
            </div>
          </li>
        }
      </ul>

      <div
        class="mt-14 grid gap-6 md:grid-flow-dense md:grid-cols-2 lg:grid-cols-3"
        data-testid="home-featured"
      >
        @for (block of featured; track block.entry.id; let i = $index) {
          <app-catalog-card
            [appReveal]="(i % 3) * stagger"
            [entry]="block.entry"
            [large]="block.large"
            [class]="block.placement"
          />
        }
      </div>

      <a voltButton variant="outline" size="lg" class="group mt-10" [routerLink]="path('/blocks')">
        {{ t('gallery.blocks.browse') }}
        <lmn-arrow-right
          [size]="16"
          class="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </a>
    </section>
  `,
})
export class HomeBlocks {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  protected readonly promises = PROMISES;
  protected readonly featured = FEATURED_BLOCKS.map(({ slug, large }, index) => ({
    entry: blockEntry(slug),
    large,
    // The first large card opens on the left, the second on the right.
    placement: large
      ? `md:col-span-2 lg:row-span-2 ${index === 0 ? 'lg:col-start-1' : 'lg:col-start-2'}`
      : '',
  }));
  protected readonly stagger = MOTION.stagger;
}
