import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';

/*
 * Checkbox, Switch, Select, Input and Textarea on the real platform-server, several requests in
 * flight in one process. Each request is a new application: the ids Volt generates are numbered per
 * application, so every request renders the same ids and the browser, counting the same components
 * during hydration, arrives at them too.
 */

export function describeFormFieldSsrContract(
  backend: string,
  components: readonly Type<unknown>[]
): void {
  @Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, ...components],
    template: `
      <volt-form-field>
        <volt-label>Email</volt-label>
        <volt-input [formControl]="text" />
        <volt-hint>Work email.</volt-hint>
      </volt-form-field>
      <volt-form-field>
        <volt-label>Notes</volt-label>
        <volt-textarea [formControl]="text" />
      </volt-form-field>
      <volt-form-field>
        <volt-label>Plan</volt-label>
        <volt-select [formControl]="plan" required>
          <volt-select-content>
            <volt-select-item value="free">Free</volt-select-item>
          </volt-select-content>
        </volt-select>
        <volt-hint>Billed monthly.</volt-hint>
      </volt-form-field>
      <volt-form-field>
        <volt-label>Terms</volt-label>
        <volt-checkbox [formControl]="flag" />
        <volt-error>Required.</volt-error>
      </volt-form-field>
      <volt-form-field>
        <volt-label>News</volt-label>
        <volt-switch [formControl]="flag" />
        <volt-hint>Weekly.</volt-hint>
      </volt-form-field>
      <volt-switch aria-label="Second" />
      <volt-switch id="own-switch" aria-label="Third" />
      <volt-form-field>
        <volt-label>Size</volt-label>
        <volt-radio-group [formControl]="plan">
          <volt-radio-item value="s">Small</volt-radio-item>
          <volt-radio-item value="l">Large</volt-radio-item>
        </volt-radio-group>
        <volt-hint>One size.</volt-hint>
      </volt-form-field>
      <volt-form-field>
        <volt-label>Volume</volt-label>
        <volt-slider />
        <volt-hint>Loudness.</volt-hint>
      </volt-form-field>
      <volt-form-field>
        <volt-label>Price</volt-label>
        <volt-range-slider />
        <volt-hint>Euros.</volt-hint>
      </volt-form-field>
      <volt-form-field>
        <volt-label>Fruit</volt-label>
        <volt-combobox [items]="['Apple']" />
        <volt-hint>Pick one.</volt-hint>
      </volt-form-field>
      <volt-table><volt-table-caption>Totals</volt-table-caption></volt-table>
    `,
  })
  class Root {
    text = new FormControl('', { nonNullable: true });
    plan = new FormControl<string | null>(null);
    flag = new FormControl(false, Validators.requiredTrue);
  }

  const render = () =>
    renderApplication(
      context => bootstrapApplication(Root, { providers: [provideServerRendering()] }, context),
      { document: '<!doctype html><html><head></head><body><app-root></app-root></body></html>' }
    );
  const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
  const voltIds = (html: string) => [...html.matchAll(/ id="(volt-[a-z-]+-\d+)"/g)].map(m => m[1]);

  describe(`${backend} form controls — server rendering`, () => {
    it('numbers ids per application, also when requests overlap', async () => {
      const first = await render();
      const overlapping = await Promise.all([render(), render(), render()]);
      const switches = voltIds(first).filter(id => id.startsWith('volt-switch-'));

      expect(switches).toEqual(['volt-switch-1', 'volt-switch-2']);
      expect(parse(first).getElementById('own-switch')?.getAttribute('role')).toBe('switch');
      for (const html of overlapping) expect(voltIds(html)).toEqual(voltIds(first));
    });

    it('renders the same ids whatever the process rendered before', async () => {
      // ng-primitives numbers its own parts (`ngp-label-N`) with a realm-scoped counter that
      // cannot be replaced; those are upstream's and are the one thing left out.
      const allIds = (html: string) =>
        [...parse(html).querySelectorAll('[id]')].map(e => e.id).filter(id => !/^ngp-/.test(id));
      const first = allIds(await render());
      await render();
      expect(allIds(await render())).toEqual(first);
    });

    it('wires every field in the server response, with unique ids and no dangling reference', async () => {
      const doc = parse(await render());
      const ids = [...doc.querySelectorAll('[id]')].map(element => element.id);
      expect(new Set(ids).size).toBe(ids.length);

      // Parsed in another realm, so plain attribute reads rather than DOM matchers.
      const refs = (element: Element, attribute: string) =>
        (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);
      for (const attribute of ['aria-labelledby', 'aria-describedby', 'for']) {
        for (const element of doc.querySelectorAll(`[${attribute}]`)) {
          for (const ref of refs(element, attribute)) {
            expect(doc.getElementById(ref), `${attribute} → ${ref}`).not.toBeNull();
          }
        }
      }

      const fields = [...doc.querySelectorAll('volt-form-field')];
      expect(fields).toHaveLength(9);
      for (const field of fields) {
        const label = field.querySelector('label')!;
        const control = doc.getElementById(label.getAttribute('for')!)!;
        expect(control, label.textContent!).not.toBeNull();
        expect(refs(control, 'aria-labelledby')[0]).toBe(label.id);
        const described = [...field.querySelectorAll('volt-hint > *, volt-error > *')];
        expect(refs(control, 'aria-describedby')).toEqual(described.map(element => element.id));
      }
    });
  });
}
