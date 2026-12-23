import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectAppI18n } from '@shared/i18n/i18n';
import {
  CATALOG_KINDS,
  KIND_LEDE_KEY,
  KIND_TITLE_KEY,
  entriesOf,
  listingPath,
  type CatalogKind,
} from '../../lib/catalog';

/**
 * The three catalogs side by side, each with one sentence on what it is for.
 *
 * The question a visitor brings is "which of these do I want?", and the three names alone do
 * not answer it: a block, a layout and a recipe can all contain a form. The difference is what
 * you get — a finished section, a bare structure, or behaviour over time — so that is what each
 * line says. The current catalog is marked rather than hidden, so the comparison stays whole.
 * Plain lines, not cards: they sit above the search, which must stay on the first screen.
 */
@Component({
  selector: 'app-catalog-kinds',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: 'block' },
  template: `
    <nav [attr.aria-label]="t('recipes.kinds.heading')">
      <ul class="flex flex-wrap gap-x-6 gap-y-3 md:grid md:grid-cols-3">
        @for (kind of kinds(); track kind.id) {
          <li
            class="kind text-sm leading-6 text-muted-foreground md:border-l-2 md:pl-3"
            [attr.data-current]="kind.id === current() ? '' : null"
          >
            <a
              [routerLink]="kind.path"
              [attr.aria-current]="kind.id === current() ? 'page' : null"
              class="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >{{ kind.title }}</a
            >
            <span class="ml-1.5 text-xs tabular-nums">{{ kind.count }}</span>
            <!-- On a phone the three names fit in a row; the sentences need the room of md. -->
            <span class="hidden md:block">{{ kind.body }}</span>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    .kind {
      border-color: var(--border);
    }
    .kind[data-current] {
      border-color: var(--primary);
    }
    .kind[data-current] a {
      text-decoration-line: underline;
      text-decoration-color: var(--primary);
      text-decoration-thickness: 2px;
    }
  `,
})
export class CatalogKinds {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;

  readonly current = input.required<CatalogKind>();

  protected readonly kinds = computed(() =>
    CATALOG_KINDS.map(id => ({
      id,
      path: this.translations.path(listingPath(id)),
      title: this.t(KIND_TITLE_KEY[id]),
      body: this.t(KIND_LEDE_KEY[id]),
      count: entriesOf(id).length,
    }))
  );
}
