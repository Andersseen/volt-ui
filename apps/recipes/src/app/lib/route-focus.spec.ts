import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pagePath, RouteFocus } from './route-focus';

@Component({ selector: 'app-empty', template: '' })
class Empty {}

describe('RouteFocus', () => {
  let main: HTMLElement;
  let link: HTMLButtonElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'blocks', component: Empty },
          { path: 'blocks/bento', component: Empty },
        ]),
      ],
    });
    main = document.createElement('main');
    main.id = 'main-content';
    main.tabIndex = -1;
    link = document.createElement('button');
    document.body.append(main, link);
    await TestBed.inject(Router).navigateByUrl('/blocks');
    TestBed.inject(RouteFocus).start();
    link.focus();
  });

  afterEach(() => {
    main.remove();
    link.remove();
  });

  it('moves focus to the main landmark when a link opens a different page', async () => {
    await TestBed.inject(Router).navigateByUrl('/blocks/bento');
    expect(document.activeElement).toBe(main);
  });

  it('leaves focus alone for a filter, which changes only the query', async () => {
    await TestBed.inject(Router).navigateByUrl('/blocks?category=features');
    expect(document.activeElement).toBe(link);
  });

  it('leaves focus alone when the URL names a fragment: the anchor wins', async () => {
    await TestBed.inject(Router).navigateByUrl('/blocks/bento#use');
    expect(document.activeElement).toBe(link);
  });
});

describe('RouteFocus on the first page', () => {
  it('leaves focus alone when started before the first navigation ends', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'blocks', component: Empty }])],
    });
    const main = document.createElement('main');
    main.id = 'main-content';
    main.tabIndex = -1;
    document.body.append(main);
    TestBed.inject(RouteFocus).start();

    await TestBed.inject(Router).navigateByUrl('/blocks');

    expect(document.activeElement).not.toBe(main);
    main.remove();
  });
});

describe('pagePath', () => {
  it('is the path without its query or fragment', () => {
    expect(pagePath('/blocks?category=features')).toBe('/blocks');
    expect(pagePath('/blocks/bento#use')).toBe('/blocks/bento');
    expect(pagePath('')).toBe('/');
  });
});
