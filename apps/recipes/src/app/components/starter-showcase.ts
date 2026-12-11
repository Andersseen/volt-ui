import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltBadge, VoltCard } from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { Prose } from '@shared/components/prose';
import { injectAppI18n } from '@shared/i18n/i18n';
import { STARTERS as STARTER_MANIFEST } from '@shared/lib/compositions.generated';
import { CATALOG } from '../lib/catalog';
import { STARTERS_PATH, type StarterMetadata } from '../lib/starters-metadata';
import { STARTER_FILES, STARTER_INTEGRATION } from '../lib/snippets/starters';
import { CompositionSource } from './composition-source';
import { PreviewEngine } from './preview-engine';

import { SampleContentNote } from './sample-content-note';
import {
  SHOWCASE_PREVIEW_ID,
  SHOWCASE_USE_ID,
  ShowcaseHeader,
  type ShowcaseTrailStep,
} from './showcase-header';
/**
 * The frame of a starter page: what it is, the starter running, the compositions it assembles
 * (each a link to its own page), how to install and connect it, what stays with the application,
 * and its source in both distribution modes.
 *
 * The running starter arrives through `<ng-content>`, as on the block, layout and pattern pages.
 */
@Component({
  selector: 'app-starter-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ShowcaseHeader,
    PreviewEngine,
    SampleContentNote,
    CodePanel,
    CompositionSource,
    Prose,
    RouterLink,
    VoltBadge,
    VoltCard,
  ],
  template: `
    <div class="space-y-8">
      <app-showcase-header
        [title]="t(starter().labelKey)"
        [tagline]="t(starter().taglineKey)"
        [trail]="trail()"
        [useLabel]="t('gallery.use.starter')"
      />

      <app-sample-content-note [entryId]="'starters/' + starter().slug" />

      <section [id]="previewId" aria-labelledby="starter-preview" class="scroll-mt-24 space-y-3">
        <h2 id="starter-preview" class="text-lg font-semibold">{{ t('starters.preview') }}</h2>
        <div class="overflow-clip rounded-xl border border-border" data-starter-preview>
          <ng-content />
        </div>
        <app-preview-engine />
      </section>

      <div class="grid gap-4 md:grid-cols-2">
        <volt-card class="p-4 shadow-none">
          <h2 class="text-sm font-medium">{{ t('starters.assembledFrom') }}</h2>
          <ul class="mt-2 flex flex-wrap gap-1.5">
            @for (item of compositions(); track item.id) {
              <li>
                <a
                  [routerLink]="path(item.path)"
                  class="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <volt-badge
                    variant="outline"
                    class="hover:border-primary/50 hover:text-primary"
                    >{{ t(item.nameKey) }}</volt-badge
                  >
                </a>
              </li>
            }
          </ul>
        </volt-card>
        <volt-card class="p-4 shadow-none">
          <h2 class="text-sm font-medium">{{ t('starters.themesTitle') }}</h2>
          <app-prose
            class="mt-1.5 block text-sm text-muted-foreground"
            [text]="t('starters.themes')"
          />
        </volt-card>
      </div>

      <section aria-labelledby="starter-backends" class="space-y-2">
        <h2 id="starter-backends" class="text-lg font-semibold">
          {{ t('starters.backendsTitle') }}
        </h2>
        <ul class="flex flex-wrap gap-1.5">
          @for (backend of backends(); track backend) {
            <li>
              <volt-badge variant="outline"
                ><code class="font-mono text-xs">{{ backend }}</code></volt-badge
              >
            </li>
          }
        </ul>
        <app-prose class="block text-sm text-muted-foreground" [text]="t('starters.backends')" />
        <app-prose
          class="block text-sm text-muted-foreground"
          [text]="t('starters.backendsLimits')"
        />
      </section>

      <section aria-labelledby="starter-owned" class="space-y-2">
        <h2 id="starter-owned" class="text-lg font-semibold">{{ t('starters.ownedTitle') }}</h2>
        <app-prose class="block text-sm text-muted-foreground" [text]="t(ownedKey())" />
      </section>

      <app-composition-source
        [id]="useId"
        class="scroll-mt-24"
        [entryId]="'starters/' + starter().slug"
        [title]="t('starters.source')"
        [code]="files()[0].code"
        [files]="files().slice(1)"
      />

      <section class="space-y-2">
        <app-prose class="block text-sm text-muted-foreground" [text]="t('starters.integration')" />
        <app-code-panel [title]="t('starters.integrationTitle')" [code]="integration()" />
      </section>
    </div>
  `,
})
export class StarterShowcase {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly previewId = SHOWCASE_PREVIEW_ID;
  protected readonly useId = SHOWCASE_USE_ID;
  protected readonly path = this.translations.path;

  readonly starter = input.required<StarterMetadata>();

  protected readonly trail = computed((): ShowcaseTrailStep[] => [
    { label: this.t('starters.title'), path: STARTERS_PATH },
  ]);

  protected readonly files = computed(() => STARTER_FILES[this.starter().slug]);
  protected readonly integration = computed(() => STARTER_INTEGRATION[this.starter().slug]);
  protected readonly ownedKey = computed(() =>
    this.starter().slug === 'admin' ? 'starters.admin.owned' : 'starters.website.owned'
  );

  private readonly manifest = computed(() =>
    STARTER_MANIFEST.find(entry => entry.id === `starters/${this.starter().slug}`)
  );
  /** Headless backends the generated metadata verifies for this starter's whole closure. */
  protected readonly backends = computed(() => this.manifest()?.backends ?? ['ng-primitives']);

  /** The catalog entries the generated blueprint says this starter imports. */
  protected readonly compositions = computed(() => {
    const ids =
      STARTER_MANIFEST.find(entry => entry.id === `starters/${this.starter().slug}`)
        ?.compositions ?? [];
    return CATALOG.filter(entry => ids.includes(entry.id));
  });
}
