import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LAYOUT_CATEGORIES, type LayoutMetadata } from '../lib/layouts-metadata';
import { RelatedComponents } from './related-components';
import { CompositionSource } from './composition-source';
import { ShowcasePager } from './showcase-pager';
import { ShowcasePreview } from './showcase-preview';
import { VoltAlert, VoltAlertDescription, VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

import { SampleContentNote } from './sample-content-note';
import {
  SHOWCASE_PREVIEW_ID,
  SHOWCASE_USE_ID,
  ShowcaseHeader,
  type ShowcaseTrailStep,
} from './showcase-header';
/**
 * The frame every layout page shares.
 *
 * Deliberately the same shape as `BlockShowcase`, with one difference that carries the
 * whole distinction between the two tabs: this one leads with the structure in words
 * rather than with what moves. A layout is chosen by whether its arrangement matches the
 * screen you have to build, so that is what the page has to answer first.
 */
@Component({
  selector: 'app-layout-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ShowcaseHeader,
    ShowcasePager,
    ShowcasePreview,
    SampleContentNote,
    RouterLink,
    CompositionSource,
    RelatedComponents,
    VoltAlert,
    VoltAlertDescription,
    VoltCard,
  ],
  template: `
    <div class="space-y-8">
      <app-showcase-header
        [title]="t(layout().labelKey)"
        [tagline]="t(layout().taglineKey)"
        [trail]="trail()"
        [useLabel]="t('gallery.use.layout')"
      />

      <app-sample-content-note [entryId]="'layouts/' + layout().slug" />

      <app-showcase-preview [id]="previewId" [entryId]="'layouts/' + layout().slug">
        <div class="overflow-hidden rounded-xl border border-border">
          <ng-content />
        </div>
      </app-showcase-preview>

      <app-composition-source
        [id]="useId"
        class="scroll-mt-24"
        [entryId]="'layouts/' + layout().slug"
        [title]="t('gallery.layoutSource')"
        [code]="code()"
        [description]="t('gallery.layoutSourceNote')"
      />

      <div class="grid gap-4 sm:grid-cols-2">
        <volt-card class="p-4 shadow-none">
          <h2 class="text-sm font-medium">{{ t('gallery.arrangement') }}</h2>
          <p class="mt-1.5 text-sm text-muted-foreground">{{ t(layout().structureKey) }}</p>
        </volt-card>
        <volt-card class="p-4 shadow-none">
          <h2 class="text-sm font-medium">{{ t('gallery.assembledFrom') }}</h2>
          <app-related-components [atoms]="layout().atoms" />
        </volt-card>
      </div>

      <volt-alert>
        <volt-alert-description>
          {{ t('gallery.layoutUnbrandedNote') }}
          <a [routerLink]="path('/blocks')" class="text-primary underline underline-offset-4">
            {{ t('gallery.blocksGalleryLink') }}
          </a>
          {{ t('gallery.isTheOtherTab') }}
        </volt-alert-description>
      </volt-alert>

      <app-showcase-pager [entryId]="'layouts/' + layout().slug" />
    </div>
  `,
})
export class LayoutShowcase {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  readonly layout = input.required<LayoutMetadata>();
  readonly code = input.required<string>();

  /** Layouts › the layout's category, filtered. */
  protected readonly trail = computed((): ShowcaseTrailStep[] => {
    const category = LAYOUT_CATEGORIES.find(entry => entry.id === this.layout().category);
    return [
      { label: this.t('gallery.layouts.title'), path: '/layouts' },
      ...(category
        ? [
            {
              label: this.t(category.labelKey),
              path: '/layouts',
              queryParams: { category: category.id },
            },
          ]
        : []),
    ];
  });
  protected readonly previewId = SHOWCASE_PREVIEW_ID;
  protected readonly useId = SHOWCASE_USE_ID;
}
