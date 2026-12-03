import {
  Component,
  inject,
  type TemplateRef,
  type Type,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import * as Ngp from '../components/dialog';
import * as Quartz from './dialog';

/*
 * Dialog ids on both backends: stacked dialogs never share an id, an explicit id is kept, and every
 * ARIA reference points at an element of its own dialog.
 */
const declarables = (barrel: object): Type<unknown>[] =>
  Object.values(barrel).filter(
    (value): value is Type<unknown> =>
      typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)
  );

for (const [backend, barrel] of [
  ['ng-primitives', Ngp],
  ['quartz', Quartz],
] as const) {
  @Component({
    imports: declarables(barrel),
    template: `
      <ng-template #content>
        <div voltDialogOverlay></div>
        <div voltDialogContent>
          <h2 voltDialogTitle>Title</h2>
          <p voltDialogDescription>Description</p>
          <button>Ok</button>
        </div>
      </ng-template>
    `,
  })
  class Host {
    readonly content = viewChild.required<TemplateRef<never>>('content');
    readonly dialogs = inject(barrel.VoltDialogService as typeof Ngp.VoltDialogService);
  }

  describe(`${backend} dialog ids — Volt contract`, () => {
    it('keeps an explicit id and gives stacked dialogs ids and references of their own', async () => {
      const fixture = TestBed.createComponent(Host);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const { dialogs, content } = fixture.componentInstance;
      const open = (id?: string) =>
        dialogs.open(content(), {
          ...(id ? { id } : {}),
          // The fixture has no bootstrapped root component.
          viewContainerRef: fixture.componentRef.injector.get(ViewContainerRef),
        });

      const refs = [open('my-dialog'), open(), open()];
      await new Promise(resolve => setTimeout(resolve, 20));
      await fixture.whenStable();

      const panels = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')];
      expect(panels).toHaveLength(3);
      expect(refs[0].id).toBe('my-dialog');
      expect(new Set(refs.map(ref => ref.id)).size).toBe(3);
      const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const panel of panels)
        for (const attribute of ['aria-labelledby', 'aria-describedby']) {
          const target = document.getElementById(panel.getAttribute(attribute)!);
          expect(target, `${attribute} of #${panel.id}`).not.toBeNull();
          expect(panel.contains(target)).toBe(true);
        }

      dialogs.closeAll();
    });
  });
}
