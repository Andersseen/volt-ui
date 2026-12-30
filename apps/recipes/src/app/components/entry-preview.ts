import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { EntryView } from './entry-view';
import { DEFAULT_FRAME, type PreviewFrame } from '../lib/preview-frame';

/**
 * A real catalog entry, rendered at a desktop width and scaled down to its frame.
 *
 * Live, not a screenshot: it follows the visitor's theme (25 presets and dark mode), and it cannot
 * misrepresent the page behind it, because it is the same component.
 *
 * What keeps a page of them light:
 * - each entry sits in its own `@defer`, so its code is a separate file, loaded when it is shown;
 * - its CSS animations wait until it is on screen, so an entrance is seen and nothing plays unseen;
 * - only the ones near the screen exist. The others are an empty frame of the final size, so nothing
 *   moves when they arrive, and they are removed (with their animations) once they are far again.
 *   `eager` is for the first ones of a page: the server renders them and they stay.
 *
 * The host is `inert`, which is what makes a card a single link: the entries contain real buttons and
 * inputs, and `inert` takes them out of the tab order, the accessibility tree and hit testing in one
 * attribute. `pointer-events-none` alone only covers the last of the three.
 */
@Component({
  selector: 'app-entry-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EntryView],
  host: {
    inert: '',
    'aria-hidden': 'true',
    class: 'pointer-events-none block h-full w-full select-none overflow-hidden',
    '[attr.data-fit]': 'frame().fit',
  },
  template: `
    @if (shown()) {
      <div class="stage" [class.still]="!onScreen()" [style.--stage-width]="stageWidth()">
        <app-entry-view [id]="id()" />
      </div>
    }
  `,
  styleUrl: './entry-preview.css',
})
export class EntryPreview {
  /** Catalog id: `blocks/hero`, `layouts/kanban`, `recipes/data-table`. */
  readonly id = input.required<string>();
  readonly frame = input<PreviewFrame>(DEFAULT_FRAME);
  /** Rendered by the server and never removed: for the first previews of a page. */
  readonly eager = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly near = signal(false);
  /** Held still until it is on screen, and again when it leaves. Eager ones play from the server's HTML. */
  private readonly visible = signal(false);
  protected readonly onScreen = computed(() => this.eager() || this.visible());
  protected readonly shown = computed(() => this.eager() || this.near());
  protected readonly stageWidth = computed(() => `${this.frame().width}px`);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Analog's dev server runs after-render hooks during SSR too, where there is no observer.
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    afterNextRender(() => {
      if (!isBrowser || this.eager()) return;
      const observer = new IntersectionObserver(
        entries => this.near.set(entries[entries.length - 1].isIntersecting),
        // Far enough to be ready before it scrolls into view.
        { rootMargin: '500px 0px' }
      );
      observer.observe(host);
      const screen = new IntersectionObserver(
        entries => this.visible.set(entries[entries.length - 1].isIntersecting),
        { threshold: 0.25 }
      );
      screen.observe(host);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        screen.disconnect();
      });
    });
  }
}
