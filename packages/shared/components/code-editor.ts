import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { EditorLoaderService } from '../services/editor-loader.service';
import { injectAppI18n } from '../i18n/i18n';
import { ScrollRegion } from './scroll-region';

/**
 * CodeMirror's default light highlight style paints strings `#085` (4.21:1) and escapes `#e40`
 * (3.58:1) on this surface (1.4.3). Their class names are generated, so the rules are found by the
 * colour they declare.
 */
const LOW_CONTRAST_TOKENS = new Map([
  ['rgb(0, 136, 85)', '#006b43'],
  ['rgb(238, 68, 0)', '#b83300'],
  ['rgb(255, 0, 0)', '#c00000'],
]);

function darkenLightTokens(root: ShadowRoot): void {
  const sheets = [
    ...(root.adoptedStyleSheets ?? []),
    ...[...root.querySelectorAll('style')].map(style => style.sheet),
  ];
  for (const sheet of sheets) {
    for (const rule of sheet?.cssRules ?? []) {
      if (!(rule instanceof CSSStyleRule)) continue;
      const darker = LOW_CONTRAST_TOKENS.get(rule.style.color);
      if (darker) rule.style.color = darker;
    }
  }
}

export type CodeEditorLanguage = 'typescript' | 'javascript' | 'css' | 'html' | 'json';

/**
 * Read-only syntax-highlighted code view backed by the lazily loaded
 * `vertex-editor-lite` web component.
 *
 * Owns the whole editor lifecycle — loading the script (190 kB compressed) only when the view comes
 * near the screen, showing the plain code until then, pushing the value in once the element reports
 * `ready`, and following the site's light/dark theme — so callers only
 * pass code and a language. Keeping this in one place is what stops a second copy from
 * drifting onto the wrong theme, which is exactly what happened to the Create Theme
 * page while it hand-rolled its own `<pre>` block.
 */
@Component({
  selector: 'app-code-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ScrollRegion],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (editorLoaded()) {
      <vertex-editor-lite
        [attr.language]="language()"
        [attr.theme]="editorTheme()"
        [attr.line-numbers]="lineNumbers() ? 'true' : 'false'"
        class="focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring"
        [style.display]="'block'"
        [style.height]="height()"
        [style.overflow]="'auto'"
      ></vertex-editor-lite>
    } @else {
      <!-- The code itself, plain, until the editor arrives: there is nothing to wait for. -->
      <pre
        class="m-0 overflow-auto px-4 py-1 font-mono text-sm text-foreground"
        [appScrollRegion]="ariaLabel() || t('ui.codePanel.componentSource')"
        [style.height]="height()"
        >{{ code() }}</pre>
    }
  `,
})
export class CodeEditor implements OnInit {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly code = input.required<string>();
  readonly ariaLabel = input<string>('');
  readonly language = input<CodeEditorLanguage>('typescript');
  readonly height = input<string>('400px');
  readonly lineNumbers = input<boolean>(true);

  protected readonly editorTheme = signal<'light' | 'dark'>('light');
  protected readonly editorLoaded = signal(false);

  private readonly hostElement = inject(ElementRef).nativeElement as HTMLElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly editorLoader = inject(EditorLoaderService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly readyListenerAttached = new WeakSet<HTMLElement>();

  /** The plain code had the focus when the editor replaced it: the editor takes it over. */
  private keepFocus = false;

  private readonly syncEditorEffect = afterRenderEffect(() => {
    const code = this.code();
    const theme = this.editorTheme();
    const ariaLabel = this.ariaLabel() || this.t('ui.codePanel.componentSource');
    // Re-run once the editor element actually lands in the DOM.
    void this.editorLoaded();

    const editor = this.hostElement.querySelector('vertex-editor-lite') as
      (HTMLElement & { _ready?: boolean; setValue?: (value: string) => void }) | null;
    if (!editor) return;

    if (editor._ready && typeof editor.setValue === 'function') {
      editor.setValue(code);
      editor.setAttribute('theme', theme);
      this.setEditorAccessibleName(editor, ariaLabel);
    } else if (!this.readyListenerAttached.has(editor)) {
      this.readyListenerAttached.add(editor);
      editor.addEventListener(
        'ready',
        () => {
          editor.setValue?.(this.code());
          editor.setAttribute('theme', this.editorTheme());
          this.setEditorAccessibleName(
            editor,
            this.ariaLabel() || this.t('ui.codePanel.componentSource')
          );
          if (this.keepFocus) this.focusScroller(editor);
        },
        { once: true }
      );
    }
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        void this.startEditor();
      },
      // Close, not far ahead: until it is ready the reader has the plain code.
      { rootMargin: '200px 0px' }
    );
    observer.observe(this.hostElement);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private async startEditor(): Promise<void> {
    await this.editorLoader.loadEditor();
    this.keepFocus = this.hostElement.contains(this.document.activeElement);
    this.editorLoaded.set(true);

    this.syncThemeFromDocument();
    const observer = new MutationObserver(() => this.syncThemeFromDocument());
    observer.observe(document.documentElement, { attributeFilter: ['class'] });
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private focusScroller(editor: HTMLElement): void {
    this.keepFocus = false;
    editor.shadowRoot?.querySelector<HTMLElement>('.cm-scroller')?.focus();
  }

  private syncThemeFromDocument(): void {
    this.editorTheme.set(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }

  /**
   * Names the editor's read-only textbox, and makes the element that owns the overflow a named tab
   * stop. Vertex puts `tabindex="-1"` on it, so the code below the fold was unreachable by keyboard
   * (CT-02). It is the scroller, not the textbox: WebKit does not scroll an ancestor from a focused,
   * non-editable textbox, and CodeMirror would take the arrow keys for its own cursor.
   */
  private setEditorAccessibleName(editor: HTMLElement, label: string): void {
    const root = editor.shadowRoot;
    root
      ?.querySelector<HTMLElement>('.cm-content[role="textbox"]')
      ?.setAttribute('aria-label', label);
    const scroller = root?.querySelector<HTMLElement>('.cm-scroller');
    scroller?.setAttribute('tabindex', '0');
    scroller?.setAttribute('role', 'region');
    scroller?.setAttribute('aria-label', label);
    // Vertex's dark theme paints comments and line numbers #7d8799, 3.9:1 on its own background
    // (1.4.3). A darker background lifts every token past 4.5:1 without restyling the syntax.
    if (root && !root.querySelector('style[data-contrast]')) {
      const style = this.document.createElement('style');
      style.setAttribute('data-contrast', '');
      style.textContent =
        ':host([theme="dark"]) :is(.cm-editor, .cm-gutters) { background-color: #1a1d23 !important; }';
      root.appendChild(style);
    }
    if (root) darkenLightTokens(root);
  }
}
