import { Component, signal, type Type } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import * as ngp from '../components/dialog';
import * as quartz from './dialog';

type Engine = Pick<
  typeof ngp,
  'VoltDialogRoot' | 'VoltDialogOverlay' | 'VoltDialogContent' | 'VoltDialogTitle'
>;

const TEMPLATE = `
  <button (click)="open.set(true)">Open</button>
  <ng-template
    voltDialogRoot
    #root="voltDialogRoot"
    [open]="open()"
    (openChange)="onOpenChange($event, root)"
    (closed)="onClosed()"
    let-close="close"
  >
    <div voltDialogOverlay></div>
    <div voltDialogContent>
      <h2 voltDialogTitle>Edit</h2>
      <button (click)="close('saved')">Save</button>
    </div>
  </ng-template>
`;

function host(engine: Engine): Type<Host> {
  @Component({
    imports: [
      engine.VoltDialogRoot,
      engine.VoltDialogOverlay,
      engine.VoltDialogContent,
      engine.VoltDialogTitle,
    ],
    template: TEMPLATE,
  })
  class EngineHost extends Host {}
  return EngineHost;
}

class Host {
  readonly open = signal(false);
  closes = 0;
  /** How many closes are answered by reopening at once. */
  reopenOnClosed = 0;
  reopenOnOpenChange = 0;

  onOpenChange(value: boolean, root: { reopen(): void }): void {
    this.open.set(value);
    if (!value && this.reopenOnOpenChange > 0) {
      this.reopenOnOpenChange--;
      root.reopen();
    }
  }

  onClosed(): void {
    this.closes++;
    if (this.reopenOnClosed > 0) {
      this.reopenOnClosed--;
      this.open.set(true);
    }
  }
}

describe.each([
  ['ng-primitives', ngp as Engine],
  ['quartz', quartz as unknown as Engine],
])('controlled dialog reopening (%s)', (_, engine) => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach(el => el.remove()));

  async function openDialog() {
    const { fixture } = await render(host(engine));
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('dialog', { name: 'Edit' });
    return { fixture, user, state: fixture.componentInstance };
  }

  async function settled(state: Host, closes: number) {
    await waitFor(() => expect(state.closes).toBe(closes));
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(1));
    expect(state.open()).toBe(true);
  }

  it('reopens when a (closed) handler sets open back to true', async () => {
    const { user, state } = await openDialog();
    state.reopenOnClosed = 1;
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await settled(state, 1);
  });

  it('reopens after Escape, repeatedly, with one close event per close', async () => {
    const { user, state } = await openDialog();
    state.reopenOnClosed = 2;
    await user.keyboard('{Escape}');
    await settled(state, 1);
    await user.keyboard('{Escape}');
    await settled(state, 2);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(state.closes).toBe(3);
    expect(state.open()).toBe(false);
  });

  it('reopens through reopen() when asked from (openChange)', async () => {
    const { user, state } = await openDialog();
    state.reopenOnOpenChange = 1;
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await settled(state, 1);
  });

  it('settles on the last value after rapid programmatic writes', async () => {
    const { fixture, state } = await openDialog();
    state.open.set(false);
    fixture.detectChanges();
    state.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(1));
    expect(state.open()).toBe(true);
  });

  it('leaves no portal behind when destroyed while open', async () => {
    const { fixture } = await openDialog();
    fixture.destroy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.querySelector('[voltDialogOverlay]')).toBeNull();
  });
});
