import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { VoltNativeButton, VoltToggleGroup, VoltToggleGroupItem } from 'volt';
import { ScrollRegion } from '@shared/components/scroll-region';
import { injectAppI18n, type PlainTranslationKey } from '@shared/i18n/i18n';
import { CATALOG, isolatedPath } from '../lib/catalog';
import { PreviewEngine } from './preview-engine';
import { PreviewHeadings } from './preview-headings';

/** The attributes that carry the visitor's theme on `<html>` (see index.html). */
const THEME_ATTRIBUTES = ['class', 'style', 'data-color', 'data-style', 'data-density'];

const FULL = 'full';

/**
 * The live preview of an entry, at the page's width or in a phone- or tablet-sized viewport.
 *
 * The page's own render (projected) is what the server sends and what a visitor sees first. The
 * narrow widths are an `<iframe>` of the entry's isolated page, because Tailwind's breakpoints
 * answer to the viewport: a narrower box would show the desktop layout squeezed, which is not what
 * a visitor would ship. The frame has the height of a device and scrolls like one, so sticky and
 * full-height sections behave.
 */
@Component({
  selector: 'app-showcase-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PreviewEngine,
    PreviewHeadings,
    ScrollRegion,
    VoltNativeButton,
    VoltToggleGroup,
    VoltToggleGroupItem,
  ],
  host: { class: 'block scroll-mt-24 space-y-2' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <!-- On a phone the page already is the narrow viewport. -->
      <volt-toggle-group
        type="single"
        class="hidden sm:flex"
        [allowDeselection]="false"
        [value]="[width()]"
        (valueChange)="onWidthChange($event)"
        [attr.aria-label]="t('doqs.playground.previewWidth')"
      >
        @for (option of widths; track option.value) {
          <volt-toggle-group-item [value]="option.value" size="sm">{{
            t(option.labelKey)
          }}</volt-toggle-group-item>
        }
      </volt-toggle-group>
      <app-preview-engine class="ml-auto" />
      <a voltButton variant="outline" size="sm" [href]="url()" target="_blank" rel="noopener">
        {{ t('recipes.preview.fullScreen') }}
        <span class="sr-only">{{ t('nav.externalLink') }}</span>
      </a>
    </div>

    <!-- Hidden, not removed: what the visitor did in it is still there when they come back. -->
    <div [hidden]="width() !== full" appPreviewHeadings>
      <ng-content />
    </div>
    @if (width() !== full) {
      <div
        class="overflow-x-auto rounded-xl border border-border bg-muted/40"
        [appScrollRegion]="t('doqs.playground.previewWidth')"
      >
        <iframe
          #frame
          class="mx-auto block h-[720px] bg-background"
          [src]="frameUrl()"
          [title]="frameTitle()"
          [style.width.px]="width()"
          (load)="syncTheme()"
        ></iframe>
      </div>
    }
  `,
})
export class ShowcasePreview {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;

  /** Catalog id: `blocks/hero`, `recipes/data-table`. */
  readonly entryId = input.required<string>();

  protected readonly full = FULL;
  /** A phone, a tablet, and the page's own width. */
  protected readonly widths: readonly { value: string; labelKey: PlainTranslationKey }[] = [
    { value: '390', labelKey: 'recipes.preview.phone' },
    { value: '768', labelKey: 'recipes.preview.tablet' },
    { value: FULL, labelKey: 'recipes.preview.desktop' },
  ];
  protected readonly width = signal<string>(FULL);

  private readonly entry = computed(() => {
    const entry = CATALOG.find(candidate => candidate.id === this.entryId());
    if (!entry) throw new Error(`"${this.entryId()}" is not in the catalog.`);
    return entry;
  });
  protected readonly url = computed(() => this.translations.path(isolatedPath(this.entry())));

  private readonly sanitizer = inject(DomSanitizer);
  /** Trusted: a path of this site, built from the catalog and never from the address. */
  protected readonly frameUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.url())
  );
  protected readonly frameTitle = computed(
    () => `${this.t(this.entry().nameKey)} · ${this.width()} px`
  );

  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');
  private readonly document = inject(DOCUMENT);

  constructor() {
    const destroyRef = inject(DestroyRef);
    // The framed page reads the theme when it loads; this keeps it in step with the header's switch.
    afterNextRender(() => {
      const observer = new MutationObserver(() => this.syncTheme());
      observer.observe(this.document.documentElement, { attributeFilter: THEME_ATTRIBUTES });
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected onWidthChange([next]: string[]): void {
    if (next) this.width.set(next);
  }

  protected syncTheme(): void {
    const from = this.document.documentElement;
    const to = this.frame()?.nativeElement.contentDocument?.documentElement;
    if (!to) return;
    for (const name of THEME_ATTRIBUTES) {
      const value = from.getAttribute(name);
      if (value === null) to.removeAttribute(name);
      else if (to.getAttribute(name) !== value) to.setAttribute(name, value);
    }
  }
}
