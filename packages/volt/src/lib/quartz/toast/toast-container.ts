import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  input,
  type Signal,
  type TemplateRef,
  type Type,
} from '@angular/core';
import type { Toast, ToastPosition } from '@quartz-headless/primitives';
import type { VoltToastConfig, VoltToastPlacement } from '../../components/toast/toast-types';
import { VOLT_TOAST_CONTEXT } from './toast-context';

/** What the service tells the container about the notifications Quartz is tracking. */
export interface VoltToastHost {
  readonly toasts: Signal<readonly Toast[]>;
  readonly config: VoltToastConfig;
  content(id: string): TemplateRef<void> | Type<unknown> | undefined;
  pause(id: string): void;
  resume(id: string): void;
  dismiss(id: string): void;
}

const POSITIONS: readonly ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

/** Quartz names the horizontal edges physically; Volt's placements say start / end. */
export const QUARTZ_POSITION: Record<VoltToastPlacement, ToastPosition> = {
  'top-start': 'top-left',
  'top-center': 'top-center',
  'top-end': 'top-right',
  'bottom-start': 'bottom-left',
  'bottom-center': 'bottom-center',
  'bottom-end': 'bottom-right',
};

/**
 * The layer the notifications render in, appended to the body by the service on first use (never on
 * the server). Quartz's `ToastService` tracks the queue, durations and pausing; this renders them
 * with Volt's toast. Each placement is its own polite live region, so a notification is announced
 * once as it appears; `qz-toast-portal` keeps the layer interactive while a Quartz modal is open.
 */
@Component({
  selector: 'volt-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NgComponentOutlet],
  host: { class: 'qz-toast-portal' },
  template: `
    @for (group of groups(); track group.position) {
      <div
        role="status"
        aria-live="polite"
        aria-atomic="false"
        tabindex="-1"
        [attr.data-volt-toast-container]="group.position"
        [style]="group.style"
      >
        @for (toast of group.toasts; track toast.id) {
          <div
            class="pointer-events-auto"
            style="pointer-events: auto"
            (mouseenter)="owner().pause(toast.id)"
            (mouseleave)="owner().resume(toast.id)"
            (focusin)="owner().pause(toast.id)"
            (focusout)="owner().resume(toast.id)"
          >
            @let content = owner().content(toast.id);
            @if (isTemplate(content)) {
              <ng-container
                [ngTemplateOutlet]="$any(content)"
                [ngTemplateOutletInjector]="injectorFor(toast.id)"
              />
            } @else if (content) {
              <ng-container
                [ngComponentOutlet]="$any(content)"
                [ngComponentOutletInjector]="injectorFor(toast.id)"
              />
            }
          </div>
        }
      </div>
    }
  `,
})
export class VoltToastContainer {
  readonly owner = input.required<VoltToastHost>();
  private readonly injector = inject(Injector);
  private readonly injectors = new Map<string, Injector>();

  protected readonly groups = computed(() => {
    const { config } = this.owner();
    const toasts = this.owner().toasts();
    return POSITIONS.flatMap(position => {
      const here = toasts.filter(toast => toast.position === position);
      if (!here.length) return [];
      // The newest notification is the one nearest the screen edge it stacks away from.
      const ordered = position.startsWith('top') ? [...here].reverse() : here;
      return [{ position, toasts: ordered, style: containerStyle(position, config) }];
    });
  });

  protected isTemplate(content: unknown): boolean {
    return typeof content === 'object' && content !== null;
  }

  protected injectorFor(id: string): Injector {
    let injector = this.injectors.get(id);
    if (!injector) {
      injector = Injector.create({
        parent: this.injector,
        providers: [
          {
            provide: VOLT_TOAST_CONTEXT,
            useValue: { id, dismiss: () => this.owner().dismiss(id) },
          },
        ],
      });
      this.injectors.set(id, injector);
    }
    return injector;
  }
}

function containerStyle(position: ToastPosition, config: VoltToastConfig): Record<string, string> {
  const style: Record<string, string> = {
    position: 'fixed',
    'z-index': String(config.zIndex),
    display: 'flex',
    'flex-direction': 'column',
    gap: `${config.gap}px`,
    // As wide as the widest notification, up to 24rem (the toast's own `max-w-sm`) and never
    // wider than the viewport allows: the same box the ng-primitives layer gives its stack.
    width: 'fit-content',
    'max-width': `min(24rem, calc(100vw - ${config.offsetLeft + config.offsetRight}px))`,
    'pointer-events': 'none',
  };
  const [vertical, horizontal] = position.split('-');
  style[vertical] = `${vertical === 'top' ? config.offsetTop : config.offsetBottom}px`;
  if (horizontal === 'center') {
    style['left'] = '50%';
    style['transform'] = 'translateX(-50%)';
  } else {
    style[horizontal] = `${horizontal === 'left' ? config.offsetLeft : config.offsetRight}px`;
  }
  return style;
}
