import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { LmnCheckIcon, LmnCopyIcon } from 'lumen-icons';
import { VoltBadge, VoltButton, VoltCard } from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

/** The slowest step fills the bar; the others are drawn against it. */
const STEPS = [
  { name: 'Install', seconds: 6 },
  { name: 'Build', seconds: 19 },
  { name: 'Test', seconds: 11 },
  { name: 'Release', seconds: 5 },
];

const COMMAND = 'tramo rollback 481';

/**
 * One deploy, taken apart: its log, the time each step took, the variables it read, the regions it
 * reached and the command that undoes it. Every card is a piece of interface with real content.
 *
 * The borders share one light. On pointer move the grid writes each card's offset from the pointer,
 * so the card next to the one you are on catches its edge. Writes are batched in one animation
 * frame. It only follows a pointer: there is nothing to stop for reduced motion, and no glow on touch.
 *
 * To adapt it, keep `glow` on each card and replace what is inside. Connect the log and the timings
 * to your own data.
 */
@Component({
  selector: 'app-feature-glow-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltBadge, VoltButton, VoltCard, LmnCheckIcon, LmnCopyIcon],
  template: `
    <section class="@container bg-background px-4 py-20 @3xl:px-6 @3xl:py-24">
      <div class="mx-auto max-w-6xl">
        <div class="flex flex-col gap-3 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <h2 class="text-balance text-3xl font-bold tracking-tight @2xl:text-4xl">
            Every deploy, step by step.
          </h2>
          <p class="font-mono text-sm text-muted-foreground">deploy 482 · main · a41f09c · 41 s</p>
        </div>

        <ul
          aria-label="Deploy 482"
          class="mt-8 grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-6"
          (pointermove)="track($event)"
          (pointerleave)="fade()"
        >
          <li class="min-w-0 @2xl:col-span-2 @4xl:col-span-4">
            <volt-card class="glow relative h-full p-5 shadow-none">
              <h3 class="text-sm font-medium">Log</h3>
              <!-- Focusable, so the arrow keys scroll a long line. -->
              <pre
                tabindex="0"
                role="region"
                aria-label="Deploy log"
                class="mt-4 overflow-x-auto font-mono text-xs leading-6 focus-visible:outline-2 focus-visible:outline-ring"
              ><code>@for (line of log; track line.at) {<span class="text-muted-foreground">{{ line.at }}</span>  <span [class]="line.done ? 'text-success' : ''">{{ line.text }}</span>
}</code></pre>
            </volt-card>
          </li>

          <li class="min-w-0 @4xl:col-span-2">
            <volt-card class="glow relative h-full p-5 shadow-none">
              <h3 class="text-sm font-medium">Time per step</h3>
              <dl class="mt-4 space-y-4">
                @for (step of steps; track step.name) {
                  <div class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-sm">
                    <dt class="text-muted-foreground">{{ step.name }}</dt>
                    <dd class="font-mono tabular-nums">{{ step.seconds }} s</dd>
                    <dd class="col-span-2 h-1.5 rounded-full bg-muted" aria-hidden="true">
                      <span
                        class="block h-full rounded-full bg-primary"
                        [style.width.%]="(step.seconds / slowest) * 100"
                      ></span>
                    </dd>
                  </div>
                }
              </dl>
            </volt-card>
          </li>

          <li class="min-w-0 @4xl:col-span-2">
            <volt-card class="glow relative h-full p-5 shadow-none">
              <h3 class="text-sm font-medium">Variables</h3>
              <ul class="mt-4 space-y-3">
                @for (variable of variables; track variable.name) {
                  <li class="flex items-center justify-between gap-3">
                    <code class="truncate font-mono text-xs">{{ variable.name }}</code>
                    <volt-badge variant="outline" class="shrink-0">{{ variable.scope }}</volt-badge>
                  </li>
                }
              </ul>
            </volt-card>
          </li>

          <li class="min-w-0 @4xl:col-span-2">
            <volt-card class="glow relative h-full p-5 shadow-none">
              <h3 class="text-sm font-medium">Live in</h3>
              <ul class="mt-4 space-y-3 text-sm">
                @for (region of regions; track region.city) {
                  <li class="flex items-center gap-2.5">
                    <span
                      class="h-2 w-2 shrink-0 rounded-full bg-success"
                      aria-hidden="true"
                    ></span>
                    {{ region.city }}
                    <span class="ml-auto font-mono text-xs text-muted-foreground"
                      >{{ region.ms }} ms</span
                    >
                  </li>
                }
              </ul>
            </volt-card>
          </li>

          <li class="min-w-0 @2xl:col-span-2 @4xl:col-span-2">
            <volt-card class="glow relative flex h-full flex-col p-5 shadow-none">
              <h3 class="text-sm font-medium">Undo it</h3>
              <div class="mt-4 flex items-center gap-2 rounded-lg bg-muted/60 py-1.5 pl-3 pr-1.5">
                <code class="min-w-0 flex-1 truncate font-mono text-xs">{{ command }}</code>
                <volt-button
                  variant="ghost"
                  size="icon"
                  [aria-label]="copied() ? 'Copied' : 'Copy rollback command'"
                  (click)="copy()"
                >
                  @if (copied()) {
                    <lmn-check [size]="16" class="text-success" />
                  } @else {
                    <lmn-copy [size]="16" />
                  }
                </volt-button>
              </div>
              <p class="mt-auto pt-4 text-sm text-muted-foreground">
                Deploy 481 is still built, so going back takes two seconds.
              </p>
            </volt-card>
          </li>
        </ul>
      </div>
    </section>
  `,
  styles: `
    .glow::before {
      content: '';
      position: absolute;
      inset: -1px;
      border-radius: inherit;
      padding: 1px;
      pointer-events: none;
      opacity: var(--on, 0);
      transition: opacity 300ms ease;
      background: radial-gradient(
        320px circle at var(--x, 50%) var(--y, 50%),
        var(--primary),
        transparent 65%
      );
      mask:
        linear-gradient(black, black) content-box,
        linear-gradient(black, black);
      mask-composite: exclude;
      -webkit-mask:
        linear-gradient(black, black) content-box,
        linear-gradient(black, black);
      -webkit-mask-composite: xor;
    }
  `,
})
export class FeatureGlowGrid {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private frame = 0;
  private pointer: { x: number; y: number } | null = null;

  protected readonly steps = STEPS;
  protected readonly slowest = Math.max(...STEPS.map(step => step.seconds));
  protected readonly command = COMMAND;
  protected readonly copied = signal(false);

  protected readonly log = [
    { at: '14:02:07', text: 'cloning main at a41f09c', done: false },
    { at: '14:02:13', text: '142 packages installed from cache', done: false },
    { at: '14:02:32', text: 'built 38 routes, 212 kB of script', done: false },
    { at: '14:02:43', text: '394 tests passed', done: false },
    { at: '14:02:46', text: 'uploading 61 changed files, 480 unchanged', done: false },
    { at: '14:02:48', text: 'live at https://shop.example.com', done: true },
  ];

  protected readonly variables = [
    { name: 'DATABASE_URL', scope: 'Production' },
    { name: 'MAIL_KEY', scope: 'Production' },
    { name: 'FEATURE_CHECKOUT', scope: 'Previews' },
    { name: 'LOG_LEVEL', scope: 'All' },
  ];

  protected readonly regions = [
    { city: 'Frankfurt', ms: 18 },
    { city: 'Montreal', ms: 24 },
    { city: 'São Paulo', ms: 41 },
    { city: 'Singapore', ms: 37 },
  ];

  constructor() {
    // The frame only exists in a browser; on the server this.frame stays 0.
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(COMMAND);
      this.copied.set(true);
    } catch {
      // No clipboard access: the command stays on screen to select by hand.
    }
  }

  protected track(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.pointer = { x: event.clientX, y: event.clientY };
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const pointer = this.pointer;
      if (!pointer) return;
      for (const card of this.cards()) {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--x', `${Math.round(pointer.x - box.left)}px`);
        card.style.setProperty('--y', `${Math.round(pointer.y - box.top)}px`);
        card.style.setProperty('--on', '1');
      }
    });
  }

  protected fade(): void {
    this.pointer = null;
    for (const card of this.cards()) card.style.setProperty('--on', '0');
  }

  private cards(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.glow'));
  }
}
