import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LmnSearchIcon, LmnXIcon } from 'lumen-icons';
import {
  injectDialogRef,
  VoltButton,
  VoltDialogContent,
  VoltDialogOverlay,
  VoltDialogTitle,
  VoltInput,
  VoltNativeButton,
} from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { searchPages, START_PATHS } from '../../lib/search/search-pages';
import { searchSite, type SearchHeadings, type SearchResult } from '../../lib/search/site-search';

/**
 * The site search. The results are real links, so they open in a new tab and announce themselves as
 * links; the arrow keys move between them, and Enter in the field opens the first one.
 */
@Component({
  selector: 'app-search-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LmnSearchIcon,
    LmnXIcon,
    RouterLink,
    VoltButton,
    VoltDialogContent,
    VoltDialogOverlay,
    VoltDialogTitle,
    VoltInput,
    VoltNativeButton,
  ],
  host: { '(keydown)': 'onKeydown($event)' },
  template: `
    <div voltDialogOverlay class="z-[60]"></div>
    <div
      voltDialogContent
      class="inset-0 top-0 left-0 z-[60] flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col rounded-none border-0 p-0 sm:inset-auto sm:top-[12vh] sm:left-1/2 sm:h-auto sm:max-h-[70vh] sm:max-w-xl sm:-translate-x-1/2 sm:rounded-xl sm:border"
      data-testid="search-dialog"
    >
      <h2 voltDialogTitle class="sr-only">{{ t('search.title') }}</h2>
      <div class="flex items-center gap-2 border-b border-border p-3">
        <lmn-search [size]="16" class="ml-1 shrink-0 text-muted-foreground" />
        <volt-input
          type="search"
          autocomplete="off"
          enterkeyhint="go"
          class="border-0 bg-transparent shadow-none"
          [aria-label]="t('search.title')"
          [placeholder]="t('search.placeholder')"
          [value]="query()"
          (valueChange)="query.set($event)"
        />
        <volt-button variant="ghost" size="icon" [aria-label]="t('search.close')" (click)="close()">
          <lmn-x [size]="16" />
        </volt-button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        <p class="px-3 py-2 text-xs text-muted-foreground" role="status" data-testid="search-count">
          @if (!searching()) {
            {{ t('search.start') }}
          } @else if (shown().length) {
            {{ t('search.results', { count: '' + shown().length }) }}
          } @else {
            {{ t('search.empty', { query: query().trim() }) }}
          }
        </p>
        <ul>
          @for (
            result of shown();
            track result.page.path + '#' + result.heading?.id;
            let first = $first
          ) {
            <li>
              <a
                voltButton
                variant="ghost"
                class="h-auto w-full justify-between gap-4 px-3 py-2.5 text-left whitespace-normal data-[first=true]:bg-accent"
                [attr.data-first]="first && searching()"
                [routerLink]="path(result.page.path)"
                [fragment]="result.heading?.id"
                data-search-result
                (click)="follow($event)"
              >
                <span class="min-w-0">
                  {{ result.page.title }}
                  @if (result.heading; as heading) {
                    <span aria-hidden="true" class="text-muted-foreground">›</span>
                    <span class="font-normal">{{ heading.text }}</span>
                  }
                </span>
                <span class="shrink-0 text-xs font-normal text-muted-foreground">{{
                  result.page.group
                }}</span>
              </a>
            </li>
          }
        </ul>
        @if (searching() && !shown().length) {
          <a
            voltButton
            variant="outline"
            size="sm"
            class="mx-3 mb-3"
            [routerLink]="path('/docs/components')"
            data-search-result
            (click)="follow($event)"
            >{{ t('search.browse') }}</a
          >
        }
      </div>
    </div>
  `,
})
export class SearchDialog {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;
  private readonly ref = injectDialogRef();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly query = signal('');
  protected readonly searching = computed(() => this.query().trim() !== '');

  private readonly pages = computed(() => searchPages(this.t));
  /** Written by the build. Until it arrives, or without it (the dev server), pages are still found. */
  private readonly headings = signal<SearchHeadings>({});

  protected readonly shown = computed<readonly SearchResult[]>(() =>
    this.searching()
      ? searchSite(this.pages(), this.headings(), this.query())
      : START_PATHS.flatMap(path => this.pages().filter(page => page.path === path)).map(page => ({
          page,
        }))
  );

  constructor() {
    void this.loadHeadings();
  }

  private async loadHeadings(): Promise<void> {
    try {
      const response = await fetch(`/search/${this.translations.locale()}.json`);
      if (response.ok) this.headings.set((await response.json()) as SearchHeadings);
    } catch {
      // Offline or no index: the pages are enough to search.
    }
  }

  protected close(): void {
    void this.ref.close();
  }

  /** The router closes the dialog when the address changes; this covers a link to where one already is. */
  protected follow(event: MouseEvent): void {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const links = [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-search-result]'),
    ];
    const input = this.host.nativeElement.querySelector('input');
    const at = links.indexOf(event.target as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (at === -1 && event.target !== input) return;
      event.preventDefault();
      const next = at + (event.key === 'ArrowDown' ? 1 : -1);
      if (next < 0) input?.focus();
      else links[Math.min(next, links.length - 1)]?.focus();
    } else if (event.key === 'Enter' && event.target === input && this.searching()) {
      event.preventDefault();
      links[0]?.click();
    } else if (
      at !== -1 &&
      event.key.length === 1 &&
      event.key !== ' ' &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      // Typing goes on where it was: the browser inserts the character in the field it now finds focused.
      input?.focus();
    }
  }
}
