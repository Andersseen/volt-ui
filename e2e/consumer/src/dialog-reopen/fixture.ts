import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * A controlled dialog that the application reopens — from its `(closed)` handler, through
 * `reopen()` in `(openChange)`, with rapid writes, and with a `close` callback kept from an
 * instance that is already gone — rendered once per headless engine from this one template.
 *
 * Everything a test asserts is in the DOM: how many times `(closed)` fired, with which results,
 * and what the application's `open` signal says. `e2e/contracts/dialog-reopen.spec.ts` drives it.
 */
const TEMPLATE = `
  <section class="flex flex-col gap-3">
    <div class="flex flex-wrap gap-2">
      <button type="button" data-testid="open" (click)="open.set(true)">Open</button>
      <button type="button" data-testid="arm-closed" (click)="reopenOnClosed.set(reopenOnClosed() + 1)">
        Reopen from (closed)
      </button>
      <button type="button" data-testid="arm-change" (click)="reopenOnChange.set(reopenOnChange() + 1)">
        Reopen with reopen()
      </button>
      <button type="button" data-testid="rapid" (click)="rapid()">Close and reopen at once</button>
      <button type="button" data-testid="rapid-frames" (click)="rapidAcrossFrames()">
        Close and reopen across frames
      </button>
      <button type="button" data-testid="stale" (click)="callStaleClose()">Call the stale close</button>
    </div>
    <output
      data-testid="state"
      [attr.data-open]="open()"
      [attr.data-closes]="closes()"
      [attr.data-results]="results().join(',')"
      [attr.data-armed-closed]="reopenOnClosed()"
      [attr.data-armed-change]="reopenOnChange()"
      [attr.data-stale]="staleCalls()"
      [attr.data-sequence]="sequence()"
    >open {{ open() }} · closed {{ closes() }} time(s)</output>

    <ng-template
      voltDialogRoot
      #root="voltDialogRoot"
      [open]="open()"
      (openChange)="onOpenChange($event, root)"
      (closed)="onClosed($event)"
      let-close="close"
    >
      <div voltDialogOverlay data-testid="backdrop"></div>
      <div voltDialogContent class="max-w-sm">
        <h2 voltDialogTitle>Edit</h2>
        <p voltDialogDescription>Generation {{ remember(close) }}</p>
        <div class="flex gap-2 pt-4">
          <button type="button" (click)="close('saved')">Save</button>
          <button type="button" (click)="close()">Cancel</button>
        </div>
      </div>
    </ng-template>
  </section>
`;

type Close = (result?: unknown) => void;

class DialogReopenState {
  readonly open = signal(false);
  readonly closes = signal(0);
  readonly results = signal<string[]>([]);
  /** How many of the next closes the `(closed)` handler answers by opening again. */
  readonly reopenOnClosed = signal(0);
  /** How many of the next closes `(openChange)` answers with `reopen()`. */
  readonly reopenOnChange = signal(0);
  readonly staleCalls = signal(0);
  /** `running` while `rapidAcrossFrames` is still writing `open`, so a test can wait for its last write. */
  readonly sequence = signal<'idle' | 'running' | 'done'>('idle');

  /** The `close` of every dialog instance rendered so far, oldest first. */
  private readonly generations: Close[] = [];

  /** Called from the template: records an instance's `close` and returns its generation. */
  remember(close: Close): number {
    if (!this.generations.includes(close)) this.generations.push(close);
    return this.generations.indexOf(close) + 1;
  }

  onOpenChange(value: boolean, root: { reopen(): void }): void {
    this.open.set(value);
    if (!value && this.reopenOnChange() > 0) {
      this.reopenOnChange.update(count => count - 1);
      root.reopen();
    }
  }

  onClosed(result: unknown): void {
    this.closes.update(count => count + 1);
    this.results.update(list => [...list, result === undefined ? 'none' : String(result)]);
    if (this.reopenOnClosed() > 0) {
      this.reopenOnClosed.update(count => count - 1);
      this.open.set(true);
    }
  }

  /** Two writes before the framework renders either. */
  rapid(): void {
    this.open.set(false);
    this.open.set(true);
  }

  /** Close in one frame, open in the next, close and open again in the two after. */
  rapidAcrossFrames(): void {
    const values = [false, true, false, true];
    this.sequence.set('running');
    const step = () => {
      const next = values.shift();
      if (next === undefined) {
        this.sequence.set('done');
        return;
      }
      this.open.set(next);
      requestAnimationFrame(step);
    };
    step();
  }

  /** Calls the `close` of the oldest instance, which no longer exists once it has been replaced. */
  callStaleClose(): void {
    this.staleCalls.update(count => count + 1);
    this.generations[0]?.('stale');
  }
}

type Engine = Pick<
  typeof primitives,
  | 'VoltDialogRoot'
  | 'VoltDialogOverlay'
  | 'VoltDialogContent'
  | 'VoltDialogTitle'
  | 'VoltDialogDescription'
>;

function fixture(selector: string, engine: Engine): Type<DialogReopenState> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      engine.VoltDialogRoot,
      engine.VoltDialogOverlay,
      engine.VoltDialogContent,
      engine.VoltDialogTitle,
      engine.VoltDialogDescription,
    ],
    template: TEMPLATE,
  })
  class Fixture extends DialogReopenState {}
  return Fixture;
}

export const DialogReopenPrimitivesFixture = fixture('app-dialog-reopen-primitives', primitives);
export const DialogReopenQuartzFixture = fixture(
  'app-dialog-reopen-quartz',
  quartz as unknown as Engine
);
