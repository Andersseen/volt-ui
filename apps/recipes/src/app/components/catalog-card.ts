import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltBadge, VoltCard, VoltCardDescription, VoltCardHeader, VoltCardTitle } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { EntryPreview } from './entry-preview';
import type { CatalogEntry } from '../lib/catalog';
import { SAMPLE_CONTENT } from '../lib/sample-content';

/**
 * One entry on a listing or the home page.
 *
 * The card is a `volt-card` with a stretched link, not one big `<a>`: a thumbnail is a live render
 * that contains real anchors, and an `<a>` inside an `<a>` is invalid HTML the parser silently
 * rewrites, which desynchronises the DOM from the server's and breaks hydration. Stretching the
 * title's link over the card keeps it one click target with a short accessible name.
 */
@Component({
  selector: 'app-catalog-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EntryPreview,
    VoltBadge,
    VoltCard,
    VoltCardHeader,
    VoltCardTitle,
    VoltCardDescription,
  ],
  host: { class: 'block min-w-0' },
  template: `
    <volt-card
      class="group relative flex h-full flex-col overflow-hidden transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background motion-safe:hover:-translate-y-1"
    >
      <div
        class="thumb relative aspect-[16/9] overflow-hidden border-b border-border"
        [class]="large() ? 'lg:aspect-auto lg:flex-1' : frameClass()"
        [attr.data-fit]="entry().frame.fit"
      >
        <!-- Out of the flow: the frame sets the height, never the full-size entry inside it. -->
        <app-entry-preview
          class="absolute inset-0"
          [id]="entry().id"
          [frame]="entry().frame"
          [eager]="eager()"
        />
      </div>
      <volt-card-header class="p-4" [class]="large() ? '' : 'flex-1'">
        @if (group()) {
          <p class="text-xs font-medium uppercase tracking-wider text-primary">{{ group() }}</p>
        }
        <div class="flex items-center justify-between gap-2">
          <volt-card-title class="text-base font-medium leading-snug group-hover:text-primary">
            <a [routerLink]="path()" class="stretched focus-visible:outline-none">{{ name() }}</a>
          </volt-card-title>
          <!-- No component-count badge here: "7 atoms" says little when comparing blocks, and the
               page's "Built from" links name the components, where a developer can act on them. -->
        </div>
        <volt-card-description>{{ summary() }}</volt-card-description>
        @if (sample()) {
          <volt-badge variant="secondary" class="mt-2 self-start">
            {{ t('gallery.sampleBadge') }}
          </volt-badge>
        }
      </volt-card-header>
    </volt-card>
  `,
  styles: `
    /* The link's focus ring is drawn around the whole card (has-[a:focus-visible]), the
       target it stands for, rather than around the title text alone. */
    .stretched::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 1;
    }

    /* Fades the crop line at the bottom of the thumbnail, so an entry taller than the frame
       reads as continuing rather than as cut off. */
    .thumb[data-fit='crop']::after {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: linear-gradient(to bottom, transparent 62%, var(--background));
    }
  `,
})
export class CatalogCard {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly entry = input.required<CatalogEntry>();
  /** Name the entry's category above its title — for a flat list, where no heading does. */
  readonly showGroup = input<boolean, unknown>(false, { transform: booleanAttribute });

  /** The card spans two rows of its grid: the preview takes the height the text leaves. */
  readonly large = input<boolean, unknown>(false, { transform: booleanAttribute });

  /** Classes for the preview's frame, when the card is wider than its neighbours. */
  readonly frameClass = input('');

  /** One of the first cards of the page: its preview is in the server's HTML. */
  readonly eager = input<boolean, unknown>(false, { transform: booleanAttribute });

  protected readonly path = computed(() => this.translations.path(this.entry().path));
  protected readonly name = computed(() => this.t(this.entry().nameKey));
  protected readonly group = computed(() => {
    const { groupKey } = this.entry();
    return this.showGroup() && groupKey ? this.t(groupKey) : '';
  });
  protected readonly sample = computed(() => SAMPLE_CONTENT.has(this.entry().id));
  protected readonly summary = computed(() => this.t(this.entry().summaryKey));
}
