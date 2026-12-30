import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  VoltButton,
  VoltEmptyState,
  VoltEmptyStateDescription,
  VoltEmptyStateTitle,
  VoltInput,
  VoltLabel,
  VoltNativeSelect,
  VoltSearch,
  VoltToggleGroup,
  VoltToggleGroupItem,
} from 'volt';
import { LmnSearchIcon } from 'lumen-icons';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { entriesOf, groupsOf, type CatalogEntry, type CatalogKind } from '../../lib/catalog';
import { CatalogCard } from '../catalog-card';
import { CatalogKinds } from './catalog-kinds';
import { CATALOG_GRID, cardWidth, type CardWidth } from './catalog-rows';
import {
  EMPTY_QUERY,
  isFiltered,
  readQuery,
  selectEntries,
  toParams,
  type CatalogQuery,
  type CatalogSort,
} from './catalog-query';

/**
 * One catalog listing — blocks, layouts or recipes — that stays usable however long it grows.
 *
 * A single long scroll stops working once a catalog has more than a handful of entries: the
 * visitor arrives with a need ("a pricing table", "something with a switch") and should get to
 * it without reading every card. So the listing leads with a search that also matches the Volt
 * atoms an entry is built from and the categories (chips, or a labelled select on a phone). One line
 * per catalog above it answers "is this the right one?" before the visitor searches the wrong one.
 *
 * The query lives in the URL, not in component state: a filtered view can be shared, survives
 * a reload, works with the back button and is rendered by the server exactly as the browser will
 * show it. This component only reads the URL and writes it back.
 *
 * With no search and the catalog order, entries stay grouped under their category headings —
 * the overview. Any search, a category or the A–Z sort flattens them into one result grid.
 */
@Component({
  selector: 'app-catalog-browser',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CatalogCard,
    CatalogKinds,
    LmnSearchIcon,
    VoltButton,
    VoltEmptyState,
    VoltEmptyStateDescription,
    VoltEmptyStateTitle,
    VoltInput,
    VoltLabel,
    VoltNativeSelect,
    VoltSearch,
    VoltToggleGroup,
    VoltToggleGroupItem,
  ],
  host: { class: 'block' },
  template: `
    <div class="space-y-10">
      <header class="max-w-3xl">
        <h1 class="text-4xl font-bold tracking-tight sm:text-5xl">{{ t(titleKey()) }}</h1>
        <p class="mt-4 text-lg leading-8 text-muted-foreground">{{ t(ledeKey()) }}</p>
      </header>

      <app-catalog-kinds [current]="kind()" />

      <div class="space-y-4">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
          <volt-search class="relative flex-1">
            <lmn-search
              [size]="16"
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <volt-input
              type="search"
              class="h-11 pl-9"
              [value]="searchText()"
              (valueChange)="update({ text: $event })"
              [placeholder]="t('recipes.browser.searchPlaceholder')"
              [aria-label]="t('recipes.browser.searchLabel')"
            />
          </volt-search>

          @if (groups().length) {
            <volt-toggle-group
              type="single"
              [allowDeselection]="false"
              [value]="[query().sort]"
              (valueChange)="sortBy($event)"
              [attr.aria-label]="t('recipes.browser.sortLabel')"
              class="self-start lg:self-auto"
            >
              <volt-toggle-group-item value="category" size="sm">
                {{ t('recipes.browser.sortCategory') }}
              </volt-toggle-group-item>
              <volt-toggle-group-item value="name" size="sm">
                {{ t('recipes.browser.sortName') }}
              </volt-toggle-group-item>
            </volt-toggle-group>
          }
        </div>

        @if (groups().length) {
          <!--
            On a phone the chips scrolled sideways and hid most categories (Features started past
            the edge, with nothing saying more were there). A labelled native select shows the
            current category and its count, and lists every other one in the platform's picker.
          -->
          <div class="space-y-1.5 sm:hidden">
            <volt-label htmlFor="catalog-category">{{
              t('recipes.browser.categoryLabel')
            }}</volt-label>
            <select
              id="catalog-category"
              voltNativeSelect
              data-testid="catalog-category-select"
              [value]="query().group || 'all'"
              (change)="filterBy([$any($event.target).value])"
            >
              <option value="all" [selected]="!query().group">
                {{ t('recipes.browser.all') }} ({{ entries().length }})
              </option>
              @for (group of groups(); track group.id) {
                <option [value]="group.id" [selected]="query().group === group.id">
                  {{ t(group.labelKey) }} ({{ counts()[group.id] }})
                </option>
              }
            </select>
          </div>

          <volt-toggle-group
            type="single"
            [allowDeselection]="false"
            [value]="[query().group || 'all']"
            (valueChange)="filterBy($event)"
            [attr.aria-label]="t('recipes.browser.categories')"
            class="hidden justify-start gap-1.5 border-0 bg-transparent pb-1 sm:flex sm:flex-wrap"
          >
            <volt-toggle-group-item value="all" size="sm" class="shrink-0" [buttonClass]="chip">
              {{ t('recipes.browser.all') }}
              <span class="count">{{ entries().length }}</span>
            </volt-toggle-group-item>
            @for (group of groups(); track group.id) {
              <volt-toggle-group-item
                [value]="group.id"
                size="sm"
                class="shrink-0"
                [buttonClass]="chip"
              >
                {{ t(group.labelKey) }}
                <span class="count">{{ counts()[group.id] }}</span>
              </volt-toggle-group-item>
            }
          </volt-toggle-group>
        }

        <div class="flex min-h-9 items-center justify-between gap-3">
          <p class="text-sm text-muted-foreground" aria-live="polite">
            {{
              t('recipes.browser.showing', {
                shown: results().length,
                total: entries().length,
              })
            }}
          </p>
          @if (filtered()) {
            <volt-button variant="ghost" size="sm" (click)="clear()">
              {{ t('recipes.browser.clear') }}
            </volt-button>
          }
        </div>
      </div>

      @if (results().length === 0) {
        <volt-empty-state class="rounded-xl border border-dashed border-border py-16">
          <volt-empty-state-title>{{ t('recipes.browser.emptyTitle') }}</volt-empty-state-title>
          <volt-empty-state-description>
            {{ t('recipes.browser.emptyBody') }}
          </volt-empty-state-description>
          <volt-button variant="outline" size="sm" class="mt-4" (click)="clear()">
            {{ t('recipes.browser.clear') }}
          </volt-button>
        </volt-empty-state>
      } @else if (sections()) {
        @for (section of sections()!; track section.id; let firstSection = $first) {
          <section class="space-y-5" [attr.aria-labelledby]="'group-' + section.id">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border pb-3">
              <h2 [id]="'group-' + section.id" class="text-xl font-semibold tracking-tight">
                {{ t(section.labelKey) }}
              </h2>
              <span class="text-sm tabular-nums text-muted-foreground">
                {{ section.entries.length }}
              </span>
            </div>
            <div [class]="grid + (kind() === 'layouts' ? ' sm:auto-rows-fr' : '')">
              @for (entry of section.entries; track entry.id; let i = $index) {
                @let width = widthOf(i, section.entries.length);
                @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
                  <app-catalog-card
                    [entry]="entry"
                    [eager]="firstSection && i < firstRow"
                    [class]="width.column"
                    [frameClass]="frameClass(width)"
                  />
                }
              }
            </div>
          </section>
        }
      } @else {
        <div [class]="grid + (kind() === 'blocks' ? '' : ' sm:auto-rows-fr')">
          @for (entry of results(); track entry.id; let i = $index) {
            @let width = widthOf(i, results().length);
            @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
              <app-catalog-card
                [entry]="entry"
                [showGroup]="true"
                [eager]="i < firstRow"
                [class]="width.column"
                [frameClass]="frameClass(width)"
              />
            }
          }
        </div>
      }

      <ng-content />
    </div>
  `,
  styles: `
    .count {
      margin-left: 0.4rem;
      font-size: 0.75rem;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class CatalogBrowser {
  private readonly translations = injectAppI18n();
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly t = this.translations.t;

  /**
   * Chips rather than a segmented bar: categories wrap onto as many lines as they need. The
   * shape goes on the item's inner button (`buttonClass`), the element that carries
   * `data-selected` and the fill — an outline on the host would frame a smaller fill.
   */
  protected readonly chip =
    'rounded-full border border-border px-3.5 data-[selected]:border-primary';

  /** The cards of the widest row: the server renders their previews, the rest wait to be near. */
  protected readonly firstRow = 3;

  protected readonly grid = CATALOG_GRID;
  protected readonly widthOf = cardWidth;

  readonly kind = input.required<CatalogKind>();
  readonly titleKey = input.required<PlainTranslationKey>();
  readonly ledeKey = input.required<PlainTranslationKey>();

  protected readonly entries = computed(() => entriesOf(this.kind()));
  protected readonly groups = computed(() => groupsOf(this.kind()));

  private readonly params = toSignal(this.route.queryParamMap);

  protected readonly query = computed((): CatalogQuery => {
    const params = this.params();
    return params ? readQuery(params, this.groups()) : EMPTY_QUERY;
  });
  /**
   * What the visitor typed and the URL does not show yet. Each keystroke navigates, and without
   * this a navigation that lands late writes its older text back over the newer one.
   */
  private readonly typed = signal<string | null>(null);
  protected readonly searchText = computed(() => this.typed() ?? this.query().text);
  private navigations = 0;

  protected readonly filtered = computed(() => isFiltered(this.query()));

  protected readonly results = computed(() =>
    selectEntries(this.entries(), this.query(), entry => this.describe(entry))
  );

  protected readonly counts = computed(() => {
    const counts: Record<string, number> = {};
    for (const entry of this.entries()) {
      if (entry.groupId) counts[entry.groupId] = (counts[entry.groupId] ?? 0) + 1;
    }
    return counts;
  });

  /** The grouped overview, or `null` when the results should be one flat grid. */
  protected readonly sections = computed(() => {
    const query = this.query();
    if (this.filtered() || query.sort !== 'category' || this.groups().length === 0) return null;
    return this.groups().map(group => ({
      ...group,
      entries: this.results().filter(entry => entry.groupId === group.id),
    }));
  });

  protected async update(change: Partial<CatalogQuery>): Promise<void> {
    if (change.text !== undefined) this.typed.set(change.text);
    const navigation = ++this.navigations;
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toParams({ ...this.query(), text: this.searchText(), ...change }),
      // Typing should not leave one history entry per keystroke.
      replaceUrl: change.text !== undefined,
      // A filter changes the results, not the page: stay where the visitor is.
      scroll: 'manual',
    });
    // The URL has caught up with the last change: from here it decides again.
    if (navigation === this.navigations) this.typed.set(null);
  }

  protected filterBy(value: readonly string[]): void {
    const group = value[0];
    if (group) void this.update({ group: group === 'all' ? '' : group });
  }

  protected sortBy(value: readonly string[]): void {
    const sort = value[0] as CatalogSort | undefined;
    if (sort) void this.update({ sort });
  }

  protected clear(): void {
    void this.update({ text: '', group: '' });
  }

  /**
   * The shape of a wider card's preview. Blocks grow with it; layouts and patterns keep the height of
   * their neighbours, because their rows are all the same height.
   */
  protected frameClass({ half, full }: CardWidth): string {
    return [
      full ? 'sm:max-xl:aspect-[16/7]' : '',
      half && this.kind() !== 'blocks' ? 'xl:aspect-[8/3]' : '',
    ].join(' ');
  }

  private describe(entry: CatalogEntry) {
    return {
      name: this.t(entry.nameKey),
      summary: this.t(entry.summaryKey),
      group: entry.groupKey ? this.t(entry.groupKey) : '',
    };
  }
}
