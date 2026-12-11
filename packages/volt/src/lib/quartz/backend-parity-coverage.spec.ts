import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import * as NgpCombobox from '../components/combobox';
import * as NgpFormField from '../components/form-field';
import * as NgpNavigationMenu from '../components/navigation-menu';
import * as NgpProgress from '../components/progress';
import * as NgpSlider from '../components/slider';
import * as NgpTextarea from '../components/textarea';
import * as QuartzCombobox from './combobox';
import * as QuartzFormField from './form-field';
import * as QuartzNavigationMenu from './navigation-menu';
import * as QuartzProgress from './progress';
import * as QuartzSlider from './slider';
import * as QuartzTextarea from './textarea';

/*
 * Differential check for the families the last Recipes compositions needed (Progress, Slider,
 * Textarea, Navigation Menu, Combobox): for the same template both backends must render the same
 * elements, with the same attributes and classes.
 *
 * Not compared, for every case (engine detail, not Volt contract; documented in
 * docs/headless-backends.md): `data-qz-*`, the `ngp*` / `qz*` directive markers, the interaction
 * hooks (`data-hover`, `data-press`, `data-focus`, `data-focus-visible`), generated id values (the
 * relationships are compared: each reference must resolve to the element with the same text) and
 * engine-owned custom properties in inline styles (`--qz-*`, `--ngp-*`).
 *
 * Recorded per case below: the attributes a family's engine writes differently on purpose.
 */
const IGNORED =
  /^(data-qz-|ngp[a-z-]*$|qz[a-z-]*$|data-hover$|data-press$|data-focus$|data-focus-visible$)/;
const REFERENCES = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls'];

const withoutEngineStyle = (style: string, ignored: readonly string[]) =>
  style
    .split(';')
    .map(d => d.trim())
    .filter(d => d && !/^--(qz|ngp)-/.test(d) && !ignored.includes(`style:${d.split(':')[0]}`))
    .join('; ');

function describeNode(root: Element, ignored: readonly string[]) {
  const byId = (id: string) => root.ownerDocument.getElementById(id);
  return [root, ...root.querySelectorAll('*')].map(el => ({
    tag: el.tagName.toLowerCase(),
    classes: [...el.classList].filter(c => !c.startsWith('ng-')).sort(),
    attrs: Object.fromEntries(
      [...el.attributes]
        .filter(a => !IGNORED.test(a.name) && a.name !== 'class' && !ignored.includes(a.name))
        .map(a => ({
          name: a.name,
          value: a.name === 'style' ? withoutEngineStyle(a.value, ignored) : a.value,
        }))
        .filter(a => !(a.name === 'style' && !a.value))
        .map(a => {
          if (a.name === 'id') return ['id', '(generated or given)'];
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

async function capture(
  imports: Type<unknown>[],
  template: string,
  props: object,
  ignored: readonly string[]
) {
  const { container, fixture } = await render(template, {
    imports: [...imports, ReactiveFormsModule],
    componentProperties: props,
  });
  await fixture.whenStable();
  const result = [...container.children].map(el => describeNode(el, ignored));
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
  NgpCombobox,
  NgpFormField,
  NgpNavigationMenu,
  NgpProgress,
  NgpSlider,
  NgpTextarea
);
const QUARTZ = declarables(
  QuartzCombobox,
  QuartzFormField,
  QuartzNavigationMenu,
  QuartzProgress,
  QuartzSlider,
  QuartzTextarea
);

interface Case {
  readonly template: string;
  readonly props?: () => object;
  /** Attribute names (or `style:<property>`) this family's engine writes differently on purpose. */
  readonly ignore?: readonly string[];
}

const CASES: Record<string, Case> = {
  progress: {
    template: `<volt-progress [value]="40"><volt-progress-label>Upload</volt-progress-label><volt-progress-value>40%</volt-progress-value></volt-progress>
      <volt-progress [value]="100" aria-label="Done" /><volt-progress [value]="null" aria-label="Waiting" />`,
  },
  slider: {
    template: `<volt-slider [value]="30" ariaLabel="Volume" /><volt-slider [value]="2.5" [min]="0" [max]="10" [step]="0.5" ariaLabel="Gain" />`,
    // Quartz sets `touch-action: none` inline on the root (Volt's `touch-none` class says the same).
    ignore: ['style:touch-action'],
  },
  'disabled vertical slider': {
    template: `<volt-slider orientation="vertical" disabled [value]="5" ariaLabel="Level" />`,
    // A disabled Quartz thumb is also announced with aria-disabled.
    ignore: ['style:touch-action', 'aria-disabled'],
  },
  textarea: {
    template: `<volt-textarea placeholder="Write" [rows]="5" resize="none" aria-label="Notes" />
      <volt-textarea state="error" disabled aria-label="Broken" /><volt-textarea variant="filled" state="success" id="given" name="bio" readonly required aria-label="Bio" />`,
  },
  'textarea in a form field': {
    template: `<volt-form-field><volt-label>Message</volt-label><volt-textarea [formControl]="message" /><volt-hint>Plain text.</volt-hint></volt-form-field>`,
    props: () => ({ message: new FormControl('', [Validators.required]) }),
  },
  'navigation menu': {
    template: `<volt-navigation-menu aria-label="Site" variant="pill">
      <volt-navigation-menu-list>
        <volt-navigation-menu-item><a voltNavigationMenuLink href="/docs" active>Docs</a></volt-navigation-menu-item>
        <volt-navigation-menu-item><a voltNavigationMenuLink href="#about" active current="location">About</a></volt-navigation-menu-item>
        <volt-navigation-menu-item><a voltNavigationMenuLink href="/beta" disabled>Beta</a></volt-navigation-menu-item>
        <volt-navigation-menu-item value="more"><volt-navigation-menu-trigger [content]="panel">More</volt-navigation-menu-trigger></volt-navigation-menu-item>
        <volt-navigation-menu-item><volt-navigation-menu-trigger disabled [content]="panel">Locked</volt-navigation-menu-trigger></volt-navigation-menu-item>
      </volt-navigation-menu-list>
    </volt-navigation-menu>
    <ng-template #panel><volt-navigation-menu-content><a voltNavigationMenuLink href="/blog">Blog</a></volt-navigation-menu-content></ng-template>`,
    // ng-primitives models the panel as a menu (`aria-haspopup="menu"`, a roving tabindex; Volt
    // removes the list's menubar role, which its links could not satisfy); Quartz implements the APG disclosure navigation pattern, where every
    // top-level link and trigger is in the Tab order and a trigger only reports aria-expanded.
    // Quartz also disables a disabled trigger natively (both announce it with aria-disabled).
    ignore: ['role', 'aria-haspopup', 'tabindex', 'aria-orientation', 'disabled'],
  },
  combobox: {
    template: `<volt-combobox [items]="items" label="Fruit" placeholder="Pick one" [(value)]="value" />
      <volt-combobox [items]="items" label="Off" disabled />`,
    props: () => ({ items: ['Apple', 'Banana'], value: 'Apple' }),
    // A disabled Quartz combobox input is also announced with aria-disabled.
    ignore: ['aria-disabled'],
  },
};

describe('Quartz and ng-primitives render the same Progress, Slider, Textarea, Navigation Menu and Combobox', () => {
  for (const [name, spec] of Object.entries(CASES)) {
    it(name, async () => {
      const props = spec.props ?? (() => ({}));
      const ignore = spec.ignore ?? [];
      const ngp = await capture(NGP, spec.template, props(), ignore);
      const quartz = await capture(QUARTZ, spec.template, props(), ignore);
      expect(quartz).toEqual(ngp);
    });
  }
});
