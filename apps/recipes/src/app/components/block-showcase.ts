import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PreviewEngine } from './preview-engine';
import { categoryFor, type BlockMetadata } from '../lib/blocks-metadata';
import { RelatedComponents } from './related-components';
import { CompositionSource, type CompositionFile } from './composition-source';
import { VoltAlert, VoltAlertDescription, VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

export type BlockFile = CompositionFile;

import { SampleContentNote } from './sample-content-note';
import {
  SHOWCASE_PREVIEW_ID,
  SHOWCASE_USE_ID,
  ShowcaseHeader,
  type ShowcaseTrailStep,
} from './showcase-header';
/**
 * The frame every block page shares: heading, live section, what moves, and the source.
 *
 * The block itself arrives through `<ng-content>` rather than a `@switch` on the slug, so
 * a page owns its own import and this component never has to know the catalog exists.
 *
 * The preview is a plain bordered box at the column's natural width, not a scaled or
 * iframed one. Tailwind's breakpoints answer to the viewport, so shrinking the frame
 * would show the desktop layout squeezed rather than the mobile layout — a preview that
 * lies about what the visitor would ship.
 */
@Component({
  selector: 'app-block-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ShowcaseHeader,
    PreviewEngine,
    SampleContentNote,
    CompositionSource,
    RelatedComponents,
    VoltAlert,
    VoltAlertDescription,
    VoltCard,
  ],
  template: `
    <div class="space-y-8">
      <app-showcase-header
        [title]="t(block().labelKey)"
        [tagline]="t(block().taglineKey)"
        [trail]="trail()"
        [useLabel]="t('gallery.use.block')"
      />

      <app-sample-content-note [entryId]="'blocks/' + block().slug" />

      <!-- overflow-clip, not hidden: hidden makes a scroll container, which stops a block's
             position: sticky (scroll-story) from sticking to the page. -->
      <div [id]="previewId" class="scroll-mt-24 space-y-2">
        <div class="overflow-clip rounded-xl border border-border">
          <ng-content />
        </div>
        <app-preview-engine />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <volt-card class="p-4 shadow-none">
          <h2 class="text-sm font-medium">{{ t('gallery.whatMoves') }}</h2>
          <p class="mt-1.5 text-sm text-muted-foreground">{{ t(block().motionKey) }}</p>
        </volt-card>
        <volt-card class="p-4 shadow-none">
          <h2 class="text-sm font-medium">{{ t('gallery.builtFrom') }}</h2>
          <app-related-components [atoms]="block().atoms" />
        </volt-card>
      </div>

      <app-composition-source
        [id]="useId"
        class="scroll-mt-24"
        [entryId]="'blocks/' + block().slug"
        [title]="t('gallery.blockSource')"
        [code]="code()"
        [files]="files()"
        [description]="t('gallery.blockSourceNote')"
      />

      <volt-alert>
        <!-- The CSS media query is a literal, so it is passed in rather than translated. -->
        <volt-alert-description>
          {{ t('gallery.blockThemeNote', { reducedMotion: 'prefers-reduced-motion' }) }}
        </volt-alert-description>
      </volt-alert>
    </div>
  `,
})
export class BlockShowcase {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly block = input.required<BlockMetadata>();
  readonly code = input.required<string>();
  /** Sibling files the block imports (`./<name>`), shown under it so the copy is complete. */
  readonly files = input<readonly BlockFile[]>([]);

  /** Names the category above the title, so a block page says where it sits in the set. */
  protected readonly category = computed(() => categoryFor(this.block()));

  /** Blocks › the block's category, filtered — the way back to what the visitor was comparing. */
  protected readonly trail = computed((): ShowcaseTrailStep[] => [
    { label: this.t('gallery.blocks.title'), path: '/blocks' },
    {
      label: this.t(this.category().labelKey),
      path: '/blocks',
      queryParams: { category: this.category().id },
    },
  ]);
  protected readonly previewId = SHOWCASE_PREVIEW_ID;
  protected readonly useId = SHOWCASE_USE_ID;
}
