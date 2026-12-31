import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { LmnSearchIcon } from 'lumen-icons';
import { VoltDialogService, VoltNativeButton } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

/**
 * Opens the site search, by click or with Ctrl/⌘ + K. The dialog and its data are downloaded on the
 * first use, so a page that is only read carries this button and nothing else.
 */
@Component({
  selector: 'app-search-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LmnSearchIcon, VoltNativeButton],
  host: { class: 'shrink-0', '(document:keydown)': 'onKeydown($event)' },
  template: `
    <button
      voltButton
      variant="outline"
      type="button"
      class="h-9 gap-2 px-2.5 text-muted-foreground"
      data-testid="search-open"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      [attr.aria-label]="t('search.title')"
      [attr.aria-busy]="loading()"
      (click)="open()"
    >
      <lmn-search [size]="16" />
      <!-- Hidden where the full navigation leaves no room for words. -->
      <span
        aria-hidden="true"
        class="hidden items-center gap-3 md:inline-flex xl:hidden 2xl:inline-flex"
      >
        {{ t('search.open') }}
        <kbd class="rounded border border-border bg-muted px-1.5 font-mono text-[10px] leading-5">{{
          shortcut()
        }}</kbd>
      </span>
    </button>
  `,
})
export class SearchButton {
  protected readonly t = injectAppI18n().t;
  private readonly dialog = inject(VoltDialogService);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);

  protected readonly loading = signal(false);
  protected readonly shortcut = signal('Ctrl K');
  private isOpen = false;

  constructor() {
    afterNextRender(() => {
      if (/Mac|iPhone|iPad/.test(this.document.defaultView?.navigator.userAgent ?? '')) {
        this.shortcut.set('⌘ K');
      }
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
    if (event.altKey || event.shiftKey) return;
    event.preventDefault();
    void this.open();
  }

  protected async open(): Promise<void> {
    if (this.isOpen) return;
    this.isOpen = true;
    this.loading.set(true);
    try {
      const { SearchDialog } = await import('./search-dialog');
      this.loading.set(false);
      await this.dialog.open(SearchDialog, {
        injector: this.injector,
        initialFocus: 'input',
        closeOnNavigation: true,
      }).closed;
    } finally {
      this.loading.set(false);
      this.isOpen = false;
    }
  }
}
