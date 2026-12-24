import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { Prose } from '@shared/components/prose';
import { RELEASE_CAPABILITIES } from '@shared/lib/release-capabilities';
import { VoltBadge, VoltCard } from 'volt';

/*
 * Keys, not prose. The sequence is the point of this page, so the item that says why it
 * is next has to say it in the reader's language too.
 */
interface RoadmapItem {
  titleKey: PlainTranslationKey;
  summaryKey: PlainTranslationKey;
}

interface OpenItem extends RoadmapItem {
  order: number;
  scope: 'Library' | 'Docs site';
  status: 'Next' | 'Planned' | 'Exploring';
  detailKeys: readonly PlainTranslationKey[];
}

interface DeliveredItem extends RoadmapItem {
  /** The release that brought it, read from the capability the CI proves on the npm package. */
  release: string;
}

/** `@voltui/cli 1.4.0`: names and numbers, the same in every language. */
function releaseOf(capabilityId: string): string {
  const capability = RELEASE_CAPABILITIES.find(entry => entry.id === capabilityId);
  if (!capability) throw new Error(`No release capability "${capabilityId}"`);
  return `${capability.package} ${capability.since}`;
}

@Component({
  selector: 'app-roadmap-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Prose, VoltBadge, VoltCard],
  template: `
    <div class="space-y-8">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('guide.roadmapPage.title') }}</h1>
        <p class="text-lg text-muted-foreground mt-2"><app-prose key="guide.roadmapPage.lede" /></p>
      </div>

      <div class="w-full h-px bg-border"></div>

      <!-- How to read this -->
      <div class="p-4 rounded-lg border border-border bg-muted/30 space-y-2">
        <h2 class="font-medium">{{ t('guide.roadmapPage.howToTitle') }}</h2>
        <p class="text-sm text-muted-foreground"><app-prose key="guide.roadmapPage.howToBody" /></p>
        <p class="text-sm text-muted-foreground">
          <app-prose key="guide.roadmapPage.semverNote" />
        </p>
      </div>

      <!-- Ordered items. An <ol> because the sequence is the commitment, so it has to
           reach screen readers too — the numbered badge alone is decoration. -->
      <ol class="space-y-4">
        @for (item of open; track item.order) {
          <li class="p-5 rounded-lg border border-border bg-muted/30 space-y-3">
            <div class="flex flex-wrap items-center gap-3">
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold"
                aria-hidden="true"
              >
                {{ item.order }}
              </span>
              <h2 class="text-xl font-semibold tracking-tight">{{ t(item.titleKey) }}</h2>
              <volt-badge [variant]="statusVariant(item.status)">
                <span class="sr-only">{{ t('guide.roadmapPage.statusLabel') }}</span>
                {{ statusLabel(item.status) }}
              </volt-badge>
              <volt-badge variant="outline">
                <span class="sr-only">{{ t('guide.roadmapPage.scopeLabel') }}</span>
                {{ scopeLabel(item.scope) }}
              </volt-badge>
            </div>

            <p class="text-muted-foreground">{{ t(item.summaryKey) }}</p>

            @if (item.detailKeys.length) {
              <ul class="space-y-1.5 border-l border-border/50 ml-1 pl-4">
                @for (detailKey of item.detailKeys; track detailKey) {
                  <li class="text-sm text-muted-foreground"><app-prose [key]="detailKey" /></li>
                }
              </ul>
            }
          </li>
        }
      </ol>

      <!-- Delivered: no details and no position, only what it was and the release that has it. -->
      <h2 class="text-xl font-semibold tracking-tight">
        {{ t('guide.roadmapPage.v2.deliveredTitle') }}
      </h2>
      <ul class="grid gap-4 md:grid-cols-3" data-testid="roadmap-delivered">
        @for (item of delivered; track item.titleKey) {
          <li>
            <volt-card class="flex h-full flex-col gap-2 p-4">
              <volt-badge variant="success" class="self-start">
                <span class="sr-only">{{ t('guide.roadmapPage.statusLabel') }}</span>
                {{ t('guide.roadmapPage.statuses.delivered', { release: item.release }) }}
              </volt-badge>
              <h3 class="font-medium">{{ t(item.titleKey) }}</h3>
              <p class="text-sm text-muted-foreground">{{ t(item.summaryKey) }}</p>
            </volt-card>
          </li>
        }
      </ul>

      <!-- Why reliability came first -->
      <div class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight">
          {{ t('guide.roadmapPage.v2.whyTitle') }}
        </h2>
        <p class="text-muted-foreground">{{ t('guide.roadmapPage.v2.whyBody') }}</p>
      </div>

      <!-- Earlier items, deferred: said here rather than quietly dropped -->
      <div class="space-y-2">
        <h2 class="text-xl font-semibold tracking-tight">
          {{ t('guide.roadmapPage.v2.deferredTitle') }}
        </h2>
        <p class="text-muted-foreground">{{ t('guide.roadmapPage.v2.deferredBody') }}</p>
      </div>

      <!-- What is not changing -->
      <div class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight">
          {{ t('guide.roadmapPage.notChangingTitle') }}
        </h2>
        <div class="grid gap-4 md:grid-cols-3">
          <div class="p-4 rounded-lg border border-border bg-muted/30">
            <h3 class="font-medium">{{ t('guide.roadmapPage.copyInTitle') }}</h3>
            <p class="text-sm text-muted-foreground mt-1">
              {{ t('guide.roadmapPage.copyInBody') }}
            </p>
          </div>
          <div class="p-4 rounded-lg border border-border bg-muted/30">
            <h3 class="font-medium">{{ t('guide.roadmapPage.apiTitle') }}</h3>
            <p class="text-sm text-muted-foreground mt-1">{{ t('guide.roadmapPage.apiBody') }}</p>
          </div>
          <div class="p-4 rounded-lg border border-border bg-muted/30">
            <h3 class="font-medium">{{ t('guide.roadmapPage.themingTitle') }}</h3>
            <p class="text-sm text-muted-foreground mt-1">
              {{ t('guide.roadmapPage.v2.themingBody') }}
            </p>
          </div>
        </div>
      </div>

      <div class="p-4 rounded-lg border border-border bg-muted/30 text-sm text-muted-foreground">
        <app-prose key="guide.roadmapPage.feedback" />
      </div>
    </div>
  `,
})
export default class RoadmapPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  // The post-1.0 sequence of specs/v2 (plans 01-05 and 09), split by what npm already serves. The
  // headless layer and the Tailwind-free distribution of the 1.0 roadmap are deferred
  // (specs/v2/SDD.md D01, D02) and said so below.
  protected readonly open: readonly OpenItem[] = [
    {
      order: 1,
      titleKey: 'guide.roadmapPage.v2.items.composition.title',
      scope: 'Library',
      status: 'Next',
      summaryKey: 'guide.roadmapPage.v2.items.composition.summary',
      detailKeys: [
        'guide.roadmapPage.v2.items.composition.details.d1',
        'guide.roadmapPage.v2.items.composition.details.d2',
        'guide.roadmapPage.v2.items.composition.details.d3',
      ],
    },
    {
      order: 2,
      titleKey: 'guide.roadmapPage.v2.items.assistive.title',
      scope: 'Library',
      status: 'Planned',
      summaryKey: 'guide.roadmapPage.v2.items.assistive.summary',
      detailKeys: [],
    },
  ];

  protected readonly delivered: readonly DeliveredItem[] = [
    {
      titleKey: 'guide.roadmapPage.v2.items.trust.title',
      summaryKey: 'guide.roadmapPage.v2.items.trust.summary',
      release: releaseOf('cli.path'),
    },
    {
      titleKey: 'guide.roadmapPage.v2.items.updates.title',
      summaryKey: 'guide.roadmapPage.v2.items.updates.summary',
      release: releaseOf('cli.diff'),
    },
    {
      titleKey: 'guide.roadmapPage.v2.items.scaffolding.title',
      summaryKey: 'guide.roadmapPage.v2.items.scaffolding.summary',
      release: releaseOf('cli.composition'),
    },
  ];

  protected statusLabel(status: OpenItem['status']): string {
    return this.t(
      `guide.roadmapPage.statuses.${status.toLowerCase() as Lowercase<OpenItem['status']>}`
    );
  }

  protected scopeLabel(scope: OpenItem['scope']): string {
    return this.t(
      scope === 'Library' ? 'guide.roadmapPage.scopes.library' : 'guide.roadmapPage.scopes.docs'
    );
  }

  /** Solid badges: `pnpm check:contrast` proves their text at 4.5:1 in every palette. */
  protected statusVariant(status: OpenItem['status']): 'info' | 'secondary' | 'warning' {
    switch (status) {
      case 'Next':
        return 'info';
      case 'Planned':
        return 'secondary';
      case 'Exploring':
        return 'warning';
    }
  }
}
