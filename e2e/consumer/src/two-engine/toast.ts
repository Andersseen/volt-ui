import { ChangeDetectionStrategy, Component, inject, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

type Placement = primitives.VoltToastPlacement;

/**
 * Several notifications at once, in a placement taken from the query string (`?placement=`), so a
 * test measures the same stack on both engines: order, direction, gap, width, offsets. Every
 * dismissal path is a button; the counters in `data-testid="toast-state"` are what the page did.
 */
const TEMPLATE = `
  <!-- Narrower than the space left of a top-end stack, so no control sits under a notification. -->
  <section class="flex flex-wrap gap-2" style="max-width: 720px">
    <button type="button" data-testid="show-three" (click)="showThree()">Show three</button>
    <button type="button" data-testid="show-one" (click)="showOne()">Show one</button>
    <button type="button" data-testid="show-sticky" (click)="showSticky()">Show sticky</button>
    <button type="button" data-testid="show-fixed" (click)="showFixed()">Show not dismissible</button>
    <button type="button" data-testid="dismiss-first" (click)="dismissFirst()">Dismiss the first</button>
    <button type="button" data-testid="dismiss-twice" (click)="dismissTwice()">Dismiss the first twice</button>
    <button type="button" data-testid="dismiss-newest" (click)="dismissNewest()">Dismiss the newest</button>
    <button type="button" data-testid="dismiss-all" (click)="dismissAll()">Dismiss all</button>
    <output data-testid="toast-state" [attr.data-shown]="shown()" [attr.data-resolved]="resolved()">
      shown {{ shown() }} · dismiss resolved {{ resolved() }}
    </output>
  </section>
`;

interface ToastService {
  show(options: primitives.VoltToastOptions): primitives.VoltToastRef;
  dismissAll(): Promise<void>;
}

abstract class ToastState {
  protected abstract readonly toast: ToastService;
  protected readonly placement = (new URLSearchParams(location.search).get('placement') ??
    'top-end') as Placement;
  protected readonly shown = signal(0);
  protected readonly resolved = signal(0);
  private readonly refs: primitives.VoltToastRef[] = [];
  private counter = 0;

  private open(options: primitives.VoltToastOptions): void {
    this.counter++;
    this.refs.push(this.toast.show({ placement: this.placement, duration: 60_000, ...options }));
    this.shown.update(count => count + 1);
  }

  showThree(): void {
    for (let i = 0; i < 3; i++) this.showOne();
  }

  showOne(): void {
    const n = this.counter + 1;
    this.open({
      title: `Toast ${n}`,
      description:
        n % 2 ? 'Short.' : 'A longer description that wraps onto a second line in a narrow stack.',
    });
  }

  showSticky(): void {
    this.open({ title: `Sticky ${this.counter + 1}`, duration: 0 });
  }

  showFixed(): void {
    this.open({ title: `Fixed ${this.counter + 1}`, dismissible: false });
  }

  async dismissFirst(): Promise<void> {
    await this.refs.shift()?.dismiss();
    this.resolved.update(count => count + 1);
  }

  async dismissNewest(): Promise<void> {
    await this.refs.pop()?.dismiss();
    this.resolved.update(count => count + 1);
  }

  async dismissTwice(): Promise<void> {
    const ref = this.refs.shift();
    await Promise.all([ref?.dismiss(), ref?.dismiss()]);
    this.resolved.update(count => count + 1);
  }

  async dismissAll(): Promise<void> {
    this.refs.length = 0;
    await this.toast.dismissAll();
    this.resolved.update(count => count + 1);
  }
}

function fixture(selector: string, service: Type<ToastService>): Type<unknown> {
  @Component({ selector, changeDetection: ChangeDetectionStrategy.OnPush, template: TEMPLATE })
  class Fixture extends ToastState {
    protected readonly toast = inject(service);
  }
  return Fixture;
}

export const ToastPrimitives = fixture('app-toast-primitives', primitives.VoltToastService);
export const ToastQuartz = fixture('app-toast-quartz', quartz.VoltToastService);
