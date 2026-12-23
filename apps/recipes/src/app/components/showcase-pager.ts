import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltNativeButton } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { neighboursOf } from '../lib/catalog';

/** The entries before and after this one in its category: compare heroes without the listing. */
@Component({
  selector: 'app-showcase-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VoltNativeButton],
  host: { class: 'block empty:hidden' },
  template: `
    @if (links().length) {
      <nav
        [attr.aria-label]="t('ui.docs.pager')"
        class="flex flex-wrap justify-between gap-3 border-t border-border pt-6"
      >
        @for (link of links(); track link.id) {
          <a
            voltButton
            variant="outline"
            class="h-auto flex-col gap-0.5 px-4 py-2"
            [class]="link.next ? 'ml-auto items-end' : 'items-start'"
            [routerLink]="path(link.path)"
          >
            <span class="text-xs font-normal text-muted-foreground">{{ link.label }}</span>
            <span>{{ link.name }}</span>
          </a>
        }
      </nav>
    }
  `,
})
export class ShowcasePager {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  readonly entryId = input.required<string>();

  protected readonly links = computed(() => {
    const { previous, next } = neighboursOf(this.entryId());
    return [
      ...(previous ? [{ entry: previous, next: false }] : []),
      ...(next ? [{ entry: next, next: true }] : []),
    ].map(({ entry, next }) => ({
      id: entry.id,
      path: entry.path,
      name: this.t(entry.nameKey),
      label: this.t(next ? 'ui.docs.next' : 'ui.docs.previous'),
      next,
    }));
  });
}
