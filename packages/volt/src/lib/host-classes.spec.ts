import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication, type BootstrapContext } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { VoltCard, VoltNativeButton } from '../public-api';

@Component({
  selector: 'app-root',
  imports: [VoltCard, VoltNativeButton],
  template: `
    <a voltButton class="group w-full" variant="outline">static</a>
    <volt-card class="p-2">card</volt-card>
    <button voltButton>no class</button>
    <button voltButton [class]="bound()">bound</button>
  `,
})
class Page {
  readonly bound = signal('w-full');
}

const serverHtml = () =>
  renderApplication(
    (context: BootstrapContext) =>
      bootstrapApplication(Page, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><head></head><body><app-root></app-root></body></html>' }
  );

/** Hydration itself needs a browser: e2e/ssr-docs.spec.ts and e2e/quartz-consumer watch it. */
describe('injectHostClasses', () => {
  it('repeats the bound classes in the server HTML only where Angular would overwrite them', async () => {
    const body = new DOMParser().parseFromString(await serverHtml(), 'text/html').body;
    const [link, plain, bound] = [...body.querySelectorAll('a, button')];
    for (const element of [link, body.querySelector('volt-card')!]) {
      const repeated = element.getAttribute('data-volt-class')!.split(' ');
      const missing = element.className.split(' ').filter(token => !repeated.includes(token));
      expect(missing).toEqual([]);
      expect(repeated.length).toBeGreaterThan(5);
    }
    expect(plain.hasAttribute('data-volt-class')).toBe(false);
    expect(bound.hasAttribute('data-volt-class')).toBe(false);
  });

  it('writes nothing in a browser', async () => {
    const { container } = await render(Page);
    expect(container.querySelector('[data-volt-class]')).toBeNull();
    expect([...container.querySelector('volt-card')!.classList]).toEqual(
      expect.arrayContaining(['p-2', 'bg-card'])
    );
  });

  it('is what every host class binding uses', () => {
    const files = readdirSync(__dirname, { recursive: true, encoding: 'utf8' }).filter(
      file => file.endsWith('.ts') && !file.endsWith('.spec.ts') && file !== 'host-classes.ts'
    );
    const offenders = files.filter(file => {
      const source = readFileSync(join(__dirname, file), 'utf8');
      const bindings = source.match(/'\[class\]':/g)?.length ?? 0;
      return bindings !== (source.match(/= injectHostClasses\(/g)?.length ?? 0);
    });
    expect(files.length).toBeGreaterThan(100);
    expect(offenders).toEqual([]);
  });
});
