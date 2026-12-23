import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { EntryView } from '../../../components/entry-view';
import { CATALOG } from '../../../lib/catalog';

/**
 * One entry alone on the page, without the site around it: what "Expand" opens and what the
 * phone and tablet widths of a preview load in an `<iframe>`. An entry whose breakpoints answer to
 * the viewport only shows its real mobile layout in a viewport of that width.
 *
 * It is not in the sitemap and the page head marks it `noindex` (no `SeoEntry` matches it).
 */
@Component({
  selector: 'app-entry-preview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EntryView],
  template: `
    @if (entry(); as entry) {
      <app-entry-view [id]="entry.id" />
    }
  `,
})
export default class EntryPreviewPage {
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly entry = computed(() => {
    const path = `/${this.params()?.get('kind')}/${this.params()?.get('slug')}`;
    return CATALOG.find(candidate => candidate.path === path);
  });
}
