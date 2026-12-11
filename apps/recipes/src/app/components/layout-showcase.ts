import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { LayoutMetadata } from '../lib/layouts-metadata';
import { RelatedComponents } from './related-components';
import { CompositionSource } from './composition-source';
import { PreviewEngine } from './preview-engine';
import { VoltAlert, VoltAlertDescription, VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

import { SampleContentNote } from './sample-content-note';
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
    PreviewEngine,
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
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t(layout().labelKey) }}</h1>
        <p class="mt-2 text-lg text-muted-foreground">{{ t(layout().taglineKey) }}</p>
      </div>

      <app-sample-content-note [entryId]="'layouts/' + layout().slug" />

      <div class="space-y-2">
        <div class="overflow-hidden rounded-xl border border-border">
          <ng-content />
        </div>
        <app-preview-engine />
      </div>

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

      <app-composition-source
        [entryId]="'layouts/' + layout().slug"
        [title]="t('gallery.layoutSource')"
        [code]="code()"
        [description]="t('gallery.layoutSourceNote')"
      />

      <volt-alert>
        <volt-alert-description>
          {{ t('gallery.layoutUnbrandedNote') }}
          <a [routerLink]="path('/blocks')" class="text-primary underline-offset-4 hover:underline">
            {{ t('gallery.blocksGalleryLink') }}
          </a>
          {{ t('gallery.isTheOtherTab') }}
        </volt-alert-description>
      </volt-alert>
    </div>
  `,
})
export class LayoutShowcase {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  readonly layout = input.required<LayoutMetadata>();
  readonly code = input.required<string>();
}
