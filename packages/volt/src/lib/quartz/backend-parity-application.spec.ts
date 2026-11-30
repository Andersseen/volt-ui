import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import * as NgpAvatar from '../components/avatar';
import * as NgpButton from '../components/button';
import * as NgpFormField from '../components/form-field';
import * as NgpInput from '../components/input';
import * as NgpMeter from '../components/meter';
import * as NgpPagination from '../components/pagination';
import * as NgpSearch from '../components/search';
import * as NgpSelect from '../components/select';
import * as NgpSidebar from '../layouts/sidebar';
import * as QuartzAvatar from './avatar';
import * as QuartzButton from './button';
import * as QuartzFormField from './form-field';
import * as QuartzInput from './input';
import * as QuartzMeter from './meter';
import * as QuartzPagination from './pagination';
import * as QuartzSearch from './search';
import * as QuartzSelect from './select';
import * as QuartzSidebar from './sidebar';

/*
 * Differential check for the application-starter families: for the same template both backends
 * must render the same elements, with the same attributes and classes. This is what keeps themes,
 * consumer CSS and tests independent of the engine.
 *
 * Intentionally not compared (engine detail, not Volt contract; documented in
 * docs/headless-backends.md):
 *  - `data-qz-*`, and the `ngp*` / `qz*` directive marker attributes;
 *  - `data-hover` / `data-press` / `data-focus` / `data-focus-visible` (interaction state, absent
 *    before any interaction anyway);
 *  - generated id values (`id`, and the id lists of `for`, `aria-labelledby`, `aria-describedby`):
 *    the relationship is compared instead — each reference must resolve to the element with the
 *    same text in both backends;
 *  - the avatar image's inline style while it has not loaded (visually hidden either way), and
 *    engine-owned custom properties in inline styles (`--qz-meter-percent`).
 */
const IGNORED =
  /^(data-qz-|ngp[a-z-]*$|qz[a-z-]*$|data-hover$|data-press$|data-focus$|data-focus-visible$)/;
const REFERENCES = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls'];

/** Engine-owned custom properties (`--qz-*`, `--ngp-*`) are dropped from inline styles. */
const withoutEngineStyle = (style: string) =>
  style
    .split(';')
    .map(d => d.trim())
    .filter(d => d && !/^--(qz|ngp)-/.test(d))
    .join('; ');

function describeNode(root: Element) {
  const byId = (id: string) => root.ownerDocument.getElementById(id);
  return [root, ...root.querySelectorAll('*')].map(el => ({
    tag: el.tagName.toLowerCase(),
    classes: [...el.classList].filter(c => !c.startsWith('ng-')).sort(),
    attrs: Object.fromEntries(
      [...el.attributes]
        .filter(a => !IGNORED.test(a.name) && a.name !== 'class')
        .map(a => ({
          name: a.name,
          value: a.name === 'style' ? withoutEngineStyle(a.value) : a.value,
        }))
        .filter(a => !(a.name === 'style' && !a.value))
        .map(a => {
          if (a.name === 'id') return ['id', '(generated or given)'];
          if (a.name === 'style' && el.matches('img[voltavatarimage]')) return ['style', '(image)'];
          if (REFERENCES.includes(a.name))
            return [
              a.name,
              a.value
                .split(/\s+/)
                .map(id => byId(id)?.textContent?.trim() ?? `missing:${id}`)
                .join(' | '),
            ];
          return [a.name, a.value];
        })
        .sort(([a], [b]) => a.localeCompare(b))
    ),
  }));
}

async function capture(imports: Type<unknown>[], template: string, props: object = {}) {
  const { container, fixture } = await render(template, {
    imports: [...imports, ReactiveFormsModule],
    componentProperties: props,
    providers: [provideRouter([])],
  });
  await fixture.whenStable();
  const result = [...container.children].map(describeNode);
  TestBed.resetTestingModule();
  return result;
}

const declarables = (...barrels: object[]): Type<unknown>[] =>
  barrels.flatMap(barrel =>
    Object.values(barrel).filter(
      (value): value is Type<unknown> =>
        typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)
    )
  );

const NGP = declarables(
  NgpAvatar,
  NgpButton,
  NgpFormField,
  NgpInput,
  NgpMeter,
  NgpPagination,
  NgpSearch,
  NgpSelect,
  NgpSidebar
);
const QUARTZ = declarables(
  QuartzAvatar,
  QuartzButton,
  QuartzFormField,
  QuartzInput,
  QuartzMeter,
  QuartzPagination,
  QuartzSearch,
  QuartzSelect,
  QuartzSidebar
);

const CASES: Record<string, string | [string, () => object]> = {
  button: `<volt-button>Save</volt-button><volt-button variant="destructive" size="lg" disabled aria-label="Delete">×</volt-button>`,
  'native button': `<button voltButton variant="outline" size="sm" type="submit">Go</button><a voltButton href="/x" variant="link">X</a><button voltButton disabled>Off</button>`,
  search: `<volt-search><volt-input aria-label="Search" /><volt-search-clear aria-label="Clear">×</volt-search-clear></volt-search>`,
  avatar: `<volt-avatar class="size-8"><volt-avatar-fallback>AL</volt-avatar-fallback></volt-avatar><volt-avatar><img voltAvatarImage src="https://example.com/a.png" alt="A" /><volt-avatar-fallback>A</volt-avatar-fallback></volt-avatar>`,
  meter: `<volt-meter [value]="30" [max]="60"><volt-meter-label>Seats</volt-meter-label><volt-meter-value>30</volt-meter-value><volt-meter-track><volt-meter-indicator /></volt-meter-track></volt-meter>`,
  pagination: `<volt-pagination [page]="2" [pageCount]="3"><volt-pagination-first /><volt-pagination-previous />@for (p of [1, 2, 3]; track p) {<volt-pagination-button [page]="p" />}<volt-pagination-next /><volt-pagination-last /></volt-pagination>`,
  'disabled pagination': `<volt-pagination [pageCount]="2" disabled><volt-pagination-button [page]="1" /><volt-pagination-next /></volt-pagination>`,
  'form field': [
    `<volt-form-field><volt-label>Email</volt-label><volt-input [formControl]="email" type="email" /><volt-hint>Work address.</volt-hint></volt-form-field>
     <volt-form-field><volt-label>Language</volt-label><select voltNativeSelect [formControl]="lang"><option value="en">English</option></select></volt-form-field>
     <volt-label htmlFor="x">Outside</volt-label>`,
    () => ({
      email: new FormControl('', [Validators.required]),
      lang: new FormControl('en'),
    }),
  ],
  'sidebar link': `<volt-sidebar-item routerLink="/" label="Overview" [exact]="true" />`,
};

describe('Quartz and ng-primitives render the same application-starter components', () => {
  for (const [name, spec] of Object.entries(CASES)) {
    const [template, props] = typeof spec === 'string' ? [spec, () => ({})] : spec;
    it(name, async () => {
      const ngp = await capture(NGP, template, props());
      const quartz = await capture(QUARTZ, template, props());
      expect(quartz).toEqual(ngp);
    });
  }
});
