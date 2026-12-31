import { DeferBlockBehavior } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { EtymaI18n } from '@etyma/angular';
import { provideRouter, RouterLink } from '@angular/router';
import { render, screen, waitFor } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_STATS } from '../lib/generated/site-stats';
import Home from './index.page';

/** The sections under the hero arrive in their own `@defer`: the page is whole once the last one is there. */
async function renderHome() {
  const view = await render(Home, {
    providers: [provideRouter([])],
    deferBlockBehavior: DeferBlockBehavior.Playthrough,
  });
  await waitFor(() => expect(document.querySelector('app-landing-cta')).not.toBeNull());
  return view;
}

describe('official landing page', () => {
  afterEach(() => vi.restoreAllMocks());

  it('runs the sections in order and presents the primary journeys', async () => {
    // Reduced motion: every section renders its final state at once.
    vi.spyOn(window, 'matchMedia').mockImplementation(
      query =>
        ({
          matches: query.includes('reduce'),
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList
    );
    await renderHome();

    // The page itself only composes sections, so this asserts the running order holds:
    // one landmark from each, top to bottom.
    expect(
      screen.getByRole('heading', {
        name: 'Angular UI components you can install or own.',
      })
    ).toBeInTheDocument();
    for (const name of [
      'Use it before you install it.',
      'One set of components. Every look your brand needs.',
      'Install it and import it.',
      'Build the Angular interface you wanted.',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    // Asserted against the generated stats rather than literals, so the page and the repo agree.
    expect(document.querySelector('app-landing-cta')).toHaveTextContent(
      `Explore ${SITE_STATS.components} components, ${SITE_STATS.themeCombos} theme combinations`
    );
    expect(screen.getByRole('link', { name: 'See ready-made screens' })).toHaveAttribute(
      'href',
      'https://recipes.voltui.dev/'
    );
    // Navigation is a link, and the link is the only tab stop: no focusable host around it
    // (audit 20261211 H-02, six empty `volt-button[tabindex=0]` hosts from `routerLink`).
    expect(screen.getByRole('link', { name: 'Quickstart' })).toHaveAttribute(
      'href',
      '/docs/quickstart'
    );
    expect(screen.getAllByText('Browse components').length).toBeGreaterThanOrEqual(1);
    expect(
      document.querySelectorAll('volt-button[tabindex], volt-button[routerlink]')
    ).toHaveLength(0);
  });

  it('leads with the Quickstart and the catalog, and keeps Theme Studio a click away', async () => {
    const { fixture } = await renderHome();

    /*
     * Read from the directive rather than from a `routerlink` attribute. The link is a
     * binding now, because it carries the reader's language — so there is no static
     * attribute to read, and asserting on one would only ever have proved that somebody
     * typed a string into the template.
     */
    const targets = fixture.debugElement
      .queryAll(By.directive(RouterLink))
      .map(link => link.injector.get(RouterLink).urlTree?.toString());

    expect(targets).toContain('/docs/quickstart');
    expect(targets).toContain('/docs/components');
    // Theme Studio moved out of the hero into the playground section, next to what it customises.
    expect(targets).toContain('/create-theme');
  });

  it('has five sections, and a screen to use comes right after the hero', async () => {
    const { container } = await renderHome();
    const sections = [...container.querySelectorAll('app-landing-hero, app-landing-hero ~ *')].map(
      section => section.localName
    );

    expect(sections).toEqual([
      'app-landing-hero',
      'app-landing-live',
      'app-landing-playground',
      'app-landing-install',
      'app-landing-cta',
    ]);
  });

  it('names the facts an evaluator checks: license, stability policy and release notes', async () => {
    await renderHome();
    const facts = screen.getByRole('list', { name: 'Project facts' });

    expect(facts).toHaveTextContent('MIT license');
    expect(screen.getByRole('link', { name: /stability policy/ })).toHaveAttribute(
      'href',
      '/docs/versioning'
    );
    expect(screen.getByRole('link', { name: /What's new in/ })).toHaveAttribute(
      'href',
      `https://github.com/Andersseen/volt-ui/releases/tag/components-v${SITE_STATS.publishedVersion}`
    );
  });

  it("carries the reader's language into the hero links", async () => {
    const { fixture } = await render(Home, {
      providers: [provideRouter([])],
    });
    const translations = fixture.debugElement.injector.get(EtymaI18n);

    await translations.setLocale('es');
    await fixture.whenStable();

    const targets = fixture.debugElement
      .queryAll(By.directive(RouterLink))
      .map(link => link.injector.get(RouterLink).urlTree?.toString());

    expect(targets).toContain('/es/docs/quickstart');
  });
});
