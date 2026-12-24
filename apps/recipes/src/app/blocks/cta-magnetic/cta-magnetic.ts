import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { VoltButton } from 'volt';

/** How far from the button the pull starts, in pixels. */
const FIELD_RADIUS = 140;
/** Fraction of the pointer's offset the button travels. Above ~0.4 it feels unhinged. */
const PULL = 0.28;

/**
 * Sub-pixel precision is invisible and float multiplication is not exact, so without this
 * the element carries values like `-14.000000000000002px` and the style string changes on
 * frames where nothing actually moved.
 */
const round = (value: number): number => Math.round(value * 100) / 100;

/**
 * Closing call to action: one line and one button, which leans toward the pointer.
 *
 * The pull moves a wrapper around `volt-button`, because the button's host is an inline element and
 * `translate` has no effect on those. `FIELD_RADIUS` and `PULL` set how far it reaches and how much it
 * moves. With reduced motion the button stays still and the border stops turning.
 */
@Component({
  selector: 'app-cta-magnetic',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltButton],
  template: `
    <section class="@container bg-background px-4 py-20 @2xl:px-6 @2xl:py-24">
      <div
        class="cta-panel relative mx-auto max-w-5xl overflow-hidden rounded-2xl px-6 py-12 @2xl:px-12 @2xl:py-16"
        (pointermove)="pull($event)"
        (pointerleave)="release()"
      >
        <span class="cta-border" aria-hidden="true"></span>

        <div
          class="relative flex flex-col gap-8 @2xl:flex-row @2xl:items-center @2xl:justify-between"
        >
          <h2 class="max-w-xl text-balance text-3xl font-bold tracking-tight @2xl:text-4xl">
            Try one bag. Cancel from the same email.
          </h2>
          <!-- The magnet, not the button, is what moves. -->
          <span #magnet class="magnet inline-flex shrink-0 self-start @2xl:self-center">
            <volt-button size="lg" class="whitespace-nowrap">Send me one bag</volt-button>
          </span>
        </div>
      </div>
    </section>
  `,
  styles: `
    .cta-panel {
      background: color-mix(in oklab, var(--primary) 6%, var(--surface));
    }

    /* A conic gradient twice the panel's diagonal, spun slowly and clipped to a 1px band.
       Rotating an oversized square avoids registering a custom property just to animate
       an angle. */
    .cta-border {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1px;
      overflow: hidden;
      pointer-events: none;
      mask:
        linear-gradient(black, black) content-box,
        linear-gradient(black, black);
      mask-composite: exclude;
      -webkit-mask:
        linear-gradient(black, black) content-box,
        linear-gradient(black, black);
      -webkit-mask-composite: xor;
      background: color-mix(in oklch, var(--border) 90%, transparent);
    }

    .cta-border::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 220%;
      aspect-ratio: 1;
      translate: -50% -50%;
      background: conic-gradient(
        from 0deg,
        transparent 0deg,
        color-mix(in oklch, var(--primary) 90%, transparent) 60deg,
        transparent 140deg,
        transparent 220deg,
        color-mix(in oklch, var(--info) 80%, transparent) 280deg,
        transparent 340deg
      );
      animation: spin 9s linear infinite;
    }

    .magnet {
      transition: translate 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* While the pointer is inside the field the position is driven frame by frame, so the
       easing above would fight it — it exists for the snap back on pointerleave. */
    .magnet.is-pulled {
      transition: none;
    }

    @keyframes spin {
      to {
        rotate: 360deg;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .cta-border::before {
        animation: none;
      }

      .magnet,
      .magnet.is-pulled {
        transition: none;
        translate: none;
      }
    }
  `,
})
export class CtaMagnetic {
  private readonly magnet = viewChild.required<ElementRef<HTMLElement>>('magnet');

  /** Leans the button toward the pointer while it is inside the field, then lets go. */
  protected pull(event: PointerEvent): void {
    const element = this.magnet().nativeElement;

    // Respecting the preference here as well as in CSS: the transition is what the media
    // query can switch off, but the position itself is set from script.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const box = element.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);

    if (Math.hypot(dx, dy) > FIELD_RADIUS) {
      this.release();
      return;
    }

    element.classList.add('is-pulled');
    element.style.translate = `${round(dx * PULL)}px ${round(dy * PULL)}px`;
  }

  protected release(): void {
    const element = this.magnet().nativeElement;

    element.classList.remove('is-pulled');
    element.style.translate = '';
  }
}
