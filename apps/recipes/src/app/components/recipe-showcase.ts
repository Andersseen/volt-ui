import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import type { RecipeMetadata } from '../lib/recipes-metadata';
import { RelatedComponents } from './related-components';
import { CompositionSource } from './composition-source';
import { ShowcasePager } from './showcase-pager';
import { ShowcasePreview } from './showcase-preview';

import { SampleContentNote } from './sample-content-note';
import {
  SHOWCASE_PREVIEW_ID,
  SHOWCASE_USE_ID,
  ShowcaseHeader,
  type ShowcaseTrailStep,
} from './showcase-header';
/**
 * The frame every recipe page shares: name, live recipe, what it is built from, and the source.
 *
 * Same shape as `BlockShowcase` and `LayoutShowcase`. The live recipe arrives through
 * `<ng-content>` so a page owns its own import and this component never needs the catalog.
 */
@Component({
  selector: 'app-recipe-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ShowcaseHeader,
    ShowcasePager,
    ShowcasePreview,
    SampleContentNote,
    CompositionSource,
    RelatedComponents,
    VoltCard,
  ],
  template: `
    <div class="space-y-8">
      <app-showcase-header
        [title]="t(recipe().labelKey)"
        [tagline]="t(recipe().summaryKey)"
        [trail]="trail()"
        [useLabel]="t('gallery.use.pattern')"
      />

      <app-sample-content-note [entryId]="'recipes/' + recipe().slug" />

      <app-showcase-preview [id]="previewId" [entryId]="'recipes/' + recipe().slug">
        <div class="rounded-xl border border-border bg-background/50 p-6 md:p-10">
          <ng-content />
        </div>
      </app-showcase-preview>

      <app-composition-source
        [id]="useId"
        class="scroll-mt-24"
        [entryId]="'recipes/' + recipe().slug"
        [title]="t('ui.codePanel.usage')"
        [code]="code()"
      />

      <volt-card class="p-4 shadow-none">
        <h2 class="text-sm font-medium">{{ t('gallery.builtFrom') }}</h2>
        <app-related-components [atoms]="recipe().atoms" />
      </volt-card>

      <app-showcase-pager [entryId]="'recipes/' + recipe().slug" />
    </div>
  `,
})
export class RecipeShowcase {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly recipe = input.required<RecipeMetadata>();
  readonly code = input.required<string>();

  protected readonly trail = computed((): ShowcaseTrailStep[] => [
    { label: this.t('gallery.patterns.title'), path: '/patterns' },
  ]);
  protected readonly previewId = SHOWCASE_PREVIEW_ID;
  protected readonly useId = SHOWCASE_USE_ID;
}
