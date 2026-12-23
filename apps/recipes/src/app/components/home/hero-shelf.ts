import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltCard } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import type { BlockSlug } from '../../lib/blocks-metadata';
import { blockEntry } from '../../lib/catalog';
import { EntryPreview } from '../entry-preview';

/** The three blocks on the shelf: route slug and the file a visitor would copy, left to right. */
export const SHELF = [
  { slug: 'hero', file: 'hero-spotlight.ts', featured: false },
  { slug: 'pricing', file: 'pricing-tiers.ts', featured: true },
  { slug: 'bento', file: 'feature-bento.ts', featured: false },
] as const satisfies readonly { slug: BlockSlug; file: string; featured: boolean }[];

/** Three live previews with the middle card raised. On narrow screens only the middle appears. */
@Component({
  selector: 'app-hero-shelf',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VoltCard, EntryPreview],
  host: { class: 'block' },
  template: `
    <ul class="grid gap-4 md:grid-cols-3">
      @for (block of shelf; track block.slug) {
        <li [class]="block.featured ? 'min-w-0' : 'hidden min-w-0 md:mt-6 md:block'">
          <volt-card
            class="window group relative overflow-hidden rounded-xl bg-background p-0 transition-colors hover:border-primary focus-within:border-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring motion-reduce:transition-none"
          >
            <div class="relative aspect-[16/9] overflow-hidden">
              <app-entry-preview
                class="absolute inset-0"
                [id]="block.entry.id"
                [frame]="block.entry.frame"
                eager
              />
            </div>
            <div
              class="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/40 px-3 py-2 font-mono text-[11px] text-muted-foreground"
            >
              <a
                [routerLink]="path('/blocks/' + block.slug)"
                class="stretched truncate group-hover:text-primary focus-visible:outline-none"
                >blocks/{{ block.file }}</a
              >
              <span
                aria-hidden="true"
                class="group-hover:text-primary group-focus-within:text-primary"
                >→</span
              >
            </div>
          </volt-card>
        </li>
      }
    </ul>
  `,
  styles: `
    .window {
      box-shadow:
        0 0 0 1px color-mix(in oklch, var(--primary) 16%, transparent),
        0 30px 70px -30px color-mix(in oklch, var(--primary) 50%, transparent);
    }

    .stretched::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 1;
    }
  `,
})
export class HeroShelf {
  protected readonly path = injectAppI18n().path;
  protected readonly shelf = SHELF.map(block => ({ ...block, entry: blockEntry(block.slug) }));
}
