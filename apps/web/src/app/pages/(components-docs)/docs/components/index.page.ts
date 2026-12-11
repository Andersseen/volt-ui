import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ComponentPreview } from '../../../../components/component-preview';
import { MOTION } from '@shared/lib/motion';
import {
  COMPONENT_GROUPS,
  type ComponentMetadata,
  type ComponentStability,
} from '../../../../lib/component-metadata';
import { Reveal } from '@shared/components/reveal';
import { injectAppI18n } from '@shared/i18n/i18n';
import { STORYBOOK_URL } from '@shared/lib/storybook';
import {
  VoltBadge,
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
    Reveal,
    VoltBadge,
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

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="rounded-lg border border-border bg-muted/20 p-4">
          <div class="text-sm font-medium text-success">{{ t('catalog.stable') }}</div>
          <p class="mt-1 text-xs text-muted-foreground">{{ t('catalog.stableBody') }}</p>
        </div>
        <div class="rounded-lg border border-border bg-muted/20 p-4">
          <div class="text-sm font-medium text-info">{{ t('catalog.beta') }}</div>
          <p class="mt-1 text-xs text-muted-foreground">{{ t('catalog.betaBody') }}</p>
        </div>
      </div>

      <div class="w-full h-px bg-border"></div>

      <div class="p-4 rounded-lg border border-border bg-muted/30">
        <p class="text-sm">
          <span class="font-medium">{{ t('catalog.quickInstall') }}</span>
          <code class="px-1.5 py-0.5 bg-muted rounded mx-1"
            >npx &#64;voltui/cli add [component]</code
          >
          {{ t('catalog.orBrowse') }}
          <a
            routerLink="/docs/introduction"
            class="ml-1 text-primary underline underline-offset-4"
            >{{ t('catalog.learnMore') }}</a
          >
        </p>
      </div>

      <volt-card>
        <volt-card-header>
          <volt-card-title>{{ t('components.index.storybookTitle') }}</volt-card-title>
          <volt-card-description>{{ t('components.index.storybookBody') }}</volt-card-description>
        </volt-card-header>
        <volt-card-content>
          <a voltButton variant="outline" [href]="storybookUrl" target="_blank" rel="noopener">
            {{ t('components.index.storybookCta') }}
            <span class="sr-only">{{ t('nav.externalLink') }}</span>
          </a>
        </volt-card-content>
      </volt-card>

      <div class="space-y-8">
        @for (group of groups; track group.titleKey) {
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
                            [routerLink]="item.path"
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
    </div>
  `,
})
export default class ComponentsIndexPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly groups = COMPONENT_GROUPS;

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
