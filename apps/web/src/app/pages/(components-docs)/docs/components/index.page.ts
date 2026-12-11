import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ComponentPreview } from '../../../../components/component-preview';
import { MOTION } from '@shared/lib/motion';
import {
  COMPONENT_GROUPS,
  type ComponentMetadata,
  type ComponentStability,
} from '../../../../lib/component-metadata';
import { Prose } from '@shared/components/prose';
import { Reveal } from '@shared/components/reveal';
import { injectAppI18n } from '@shared/i18n/i18n';
import { STORYBOOK_URL } from '@shared/lib/storybook';
import { filterComponentGroups } from '../../../../lib/component-search';
import { recipesUrl } from '../../../../lib/recipes-site';
import {
  VoltBadge,
  VoltButton,
  VoltEmptyState,
  VoltEmptyStateDescription,
  VoltEmptyStateTitle,
  VoltFormField,
  VoltInput,
  VoltLabel,
  VoltCard,
  VoltCardContent,
  VoltCardDescription,
  VoltCardHeader,
  VoltCardTitle,
  VoltNativeButton,
} from 'volt';

@Component({
  selector: 'app-components-index-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ComponentPreview,
    Prose,
    Reveal,
    VoltBadge,
    VoltButton,
    VoltEmptyState,
    VoltEmptyStateDescription,
    VoltEmptyStateTitle,
    VoltFormField,
    VoltInput,
    VoltLabel,
    VoltCard,
    VoltCardHeader,
    VoltCardTitle,
    VoltCardDescription,
    VoltCardContent,
    VoltNativeButton,
  ],
  template: `
    <div class="space-y-8">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('components.index.title') }}</h1>
        <p class="text-lg text-muted-foreground mt-2">{{ t('components.index.description') }}</p>
      </div>

      <!-- Find first: a newcomer arrives with a need ("a modal"), not with Volt's vocabulary. -->
      <div class="space-y-3">
        <volt-form-field>
          <volt-label>{{ t('components.index.searchLabel') }}</volt-label>
          <volt-input
            type="search"
            autocomplete="off"
            [value]="query()"
            (valueChange)="query.set($event)"
            [placeholder]="t('components.index.searchPlaceholder')"
          />
        </volt-form-field>
        <div class="flex min-h-8 flex-wrap items-center justify-between gap-2">
          <p class="text-sm text-muted-foreground" aria-live="polite" data-testid="component-count">
            {{ t('components.index.showing', { shown: shownCount(), total: totalCount }) }}
          </p>
          @if (query()) {
            <volt-button variant="ghost" size="sm" (click)="query.set('')">
              {{ t('components.index.clear') }}
            </volt-button>
          }
        </div>
        <app-prose
          class="block text-sm text-muted-foreground"
          [text]="t('components.index.maturity', { versioning: path('/docs/versioning') })"
        />
      </div>

      @if (shownCount() === 0) {
        <volt-empty-state class="rounded-xl border border-dashed border-border py-12">
          <volt-empty-state-title>
            {{ t('components.index.emptyTitle', { query: query() }) }}
          </volt-empty-state-title>
          <volt-empty-state-description>
            {{ t('components.index.emptyBody') }}
          </volt-empty-state-description>
          <volt-button variant="outline" size="sm" class="mt-4" (click)="query.set('')">
            {{ t('components.index.clear') }}
          </volt-button>
        </volt-empty-state>
      }

      <div class="space-y-8">
        @for (group of shownGroups(); track group.titleKey) {
          <section class="space-y-4">
            <h2 class="text-lg font-semibold">{{ t(group.titleKey) }}</h2>
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              @for (item of group.components; track item.path; let i = $index) {
                <!--
                  One link per card, on its title, stretched over the card by its ::after. The card
                  used to be an <a> around everything, and a live preview can hold real links and
                  buttons: links cannot nest, so the HTML parser split the Breadcrumbs card into five
                  empty links and let its <nav> escape (audit 20261211 C-01, C-02, C-04). The preview
                  now sits beside the link, never inside it.
                -->
                <div
                  [appReveal]="(i % 3) * stagger"
                  class="group relative min-w-0 rounded-xl has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring"
                >
                  <volt-card
                    class="flex h-full min-w-0 flex-col overflow-hidden shadow-none transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-lg group-hover:shadow-primary/5"
                  >
                    <div
                      class="flex h-28 items-center justify-center overflow-hidden border-b border-border bg-muted/20 px-4 transition-colors group-hover:bg-muted/35"
                    >
                      <app-component-preview [name]="item.name" />
                    </div>
                    <div class="p-3">
                      <div class="flex items-center justify-between gap-2">
                        <h3 class="font-medium group-hover:text-primary">
                          <a
                            [routerLink]="path(item.path)"
                            class="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
                            >{{ itemLabel(item) }}</a
                          >
                        </h3>
                        <volt-badge class="shrink-0" [variant]="stabilityVariant(item.stability)">
                          {{ stabilityLabel(item.stability) }}
                        </volt-badge>
                      </div>
                      @if (item.descriptionKey; as descriptionKey) {
                        <p class="text-xs text-muted-foreground">{{ t(descriptionKey) }}</p>
                      }
                    </div>
                  </volt-card>
                </div>
              }
            </div>
          </section>
        }
      </div>

      <!--
        Where to go for the jobs this catalog does not do, labelled by the job: whole sections on
        Recipes, isolated states on Storybook. Below the grid, so they never push it off screen.
      -->
      <div class="grid gap-4 border-t border-border pt-8 md:grid-cols-2">
        <volt-card>
          <volt-card-header>
            <volt-card-title>{{ t('components.index.recipesTitle') }}</volt-card-title>
            <volt-card-description>{{ t('components.index.recipesBody') }}</volt-card-description>
          </volt-card-header>
          <volt-card-content>
            <a voltButton variant="outline" [href]="recipesHref()" target="_blank" rel="noopener">
              {{ t('components.index.recipesCta') }}
              <span class="sr-only">{{ t('nav.externalLink') }}</span>
            </a>
          </volt-card-content>
        </volt-card>
        <volt-card>
          <volt-card-header>
            <volt-card-title>{{ t('components.index.storybookTitle') }}</volt-card-title>
            <volt-card-description>{{
              t('components.index.storybookStates')
            }}</volt-card-description>
          </volt-card-header>
          <volt-card-content>
            <a voltButton variant="outline" [href]="storybookUrl" target="_blank" rel="noopener">
              {{ t('components.index.storybookCta') }}
              <span class="sr-only">{{ t('nav.externalLink') }}</span>
            </a>
          </volt-card-content>
        </volt-card>
      </div>
    </div>
  `,
})
export default class ComponentsIndexPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  readonly groups = COMPONENT_GROUPS;

  /** What the visitor typed. Local state: the catalog is short enough to filter as they type. */
  readonly query = signal('');

  protected readonly totalCount = COMPONENT_GROUPS.reduce(
    (sum, group) => sum + group.components.length,
    0
  );

  protected readonly shownGroups = computed(() =>
    filterComponentGroups(this.groups, this.query(), (component, group) => ({
      name: this.itemLabel(component),
      description: component.descriptionKey ? this.t(component.descriptionKey) : '',
      group: this.t(group.titleKey),
    }))
  );

  protected readonly shownCount = computed(() =>
    this.shownGroups().reduce((sum, group) => sum + group.components.length, 0)
  );

  protected readonly recipesHref = computed(() => recipesUrl(this.translations.locale()));

  protected readonly storybookUrl = STORYBOOK_URL;

  protected readonly stagger = MOTION.stagger;

  protected itemLabel(item: ComponentMetadata): string {
    return item.labelKey ? this.t(item.labelKey) : (item.label ?? item.name);
  }

  protected stabilityLabel(stability: ComponentMetadata['stability']): string {
    return this.t(`catalog.stability.${stability}`);
  }

  /**
   * Solid status badges: their text/fill pairs are the ones `pnpm check:contrast` proves at 4.5:1 in
   * every palette. The tinted `text-success` on `bg-success/15` measured 4.57:1, and `text-warning`
   * on a warning tint would not have reached 3:1.
   */
  protected stabilityVariant(stability: ComponentStability): 'success' | 'info' | 'warning' {
    switch (stability) {
      case 'stable':
        return 'success';
      case 'beta':
        return 'info';
      case 'experimental':
        return 'warning';
    }
  }
}
