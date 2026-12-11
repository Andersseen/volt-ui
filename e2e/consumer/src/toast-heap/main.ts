import {
  ChangeDetectionStrategy,
  Component,
  inject,
  provideZonelessChangeDetection,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';
import '../styles.css';

/**
 * `/toast-heap.html#<engine>`: show three notifications and dismiss them all, as often as a script
 * asks, in a PRODUCTION build (Plan 21, workstream J). The two-engine fixture declares its
 * components inside a function, which AOT cannot compile, so its production build needs the JIT
 * compiler; these are top-level, so `vite build` compiles them ahead of time with `ngDevMode` off.
 * Not part of the contract suite: specs/v2/evidence/plan-21/toast-heap/measure.mjs drives it.
 */
const TEMPLATE = `
  <button type="button" data-testid="cycle" (click)="cycle()">Show three, dismiss all</button>
  <output data-testid="cycles">{{ cycles }}</output>
`;

abstract class Cycle {
  protected abstract readonly toast: {
    show(options: primitives.VoltToastOptions): unknown;
    dismissAll(): Promise<void>;
  };
  protected cycles = 0;

  async cycle(): Promise<void> {
    for (let i = 0; i < 3; i++) this.toast.show({ title: `Toast ${i}`, duration: 60_000 });
    await new Promise(resolve => setTimeout(resolve, 50));
    await this.toast.dismissAll();
    this.cycles++;
    document.body.dataset['cycles'] = String(this.cycles);
  }
}

@Component({
  selector: 'app-heap-primitives',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: TEMPLATE,
})
class HeapPrimitives extends Cycle {
  protected readonly toast = inject(primitives.VoltToastService);
}

@Component({
  selector: 'app-heap-quartz',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: TEMPLATE,
})
class HeapQuartz extends Cycle {
  protected readonly toast = inject(quartz.VoltToastService);
}

@Component({
  selector: 'app-toast-heap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeapPrimitives, HeapQuartz],
  template: `
    @if (engine === 'quartz') {
      <app-heap-quartz />
    } @else {
      <app-heap-primitives />
    }
  `,
})
class ToastHeap {
  protected readonly engine = location.hash.slice(1);
}

bootstrapApplication(ToastHeap, {
  providers: [provideZonelessChangeDetection()],
}).catch(error => console.error(error));
