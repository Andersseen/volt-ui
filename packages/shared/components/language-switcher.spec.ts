import { EtymaI18n } from '@etyma/angular';
import { provideRouter, Router } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LanguageSwitcher } from './language-switcher';

/** A promise this test controls the resolution of, standing in for the Glossa fetch. */
function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>(res => {
    resolve = res;
  });
  return { promise, resolve };
}

/** Renders the picker in an app whose router has finished its first navigation, as on a real page. */
async function renderNavigated() {
  const result = await render(LanguageSwitcher, { providers: [provideRouter([])] });
  await result.fixture.debugElement.injector.get(Router).navigateByUrl('/');
  return result;
}

describe('LanguageSwitcher', () => {
  it('starts its name with the visible code and marks each language name with its language', async () => {
    const user = userEvent.setup();
    await renderNavigated();
    const trigger = screen.getByTestId('language-trigger');
    // Label in Name (WCAG 2.5.3, audit 20261211 H-10): the button shows EN, so its name starts with EN.
    expect(trigger).toHaveTextContent('EN');
    expect(trigger.getAttribute('aria-label')).toMatch(/^EN\b/);

    await user.click(trigger);
    // Language of Parts (WCAG 3.1.2, H-09): each option's name is in its own language.
    for (const [locale, name] of [
      ['en', 'English'],
      ['es', 'Español'],
      ['uk', 'Українська'],
    ]) {
      const option = await screen.findByTestId(`language-option-${locale}`);
      expect(option.querySelector(`[lang="${locale}"]`)).toHaveTextContent(name);
    }
  });

  it('shows a loading state while the catalog is in flight, and clears it once resolved', async () => {
    const user = userEvent.setup();
    const { fixture } = await renderNavigated();
    const translations = fixture.debugElement.injector.get(EtymaI18n);

    const gate = deferred();
    const setLocale = vi.spyOn(translations, 'setLocale').mockReturnValue(gate.promise);

    await user.click(screen.getByTestId('language-trigger'));
    const esOption = await screen.findByTestId('language-option-es');
    await user.click(esOption);
    await fixture.whenStable();

    expect(setLocale).toHaveBeenCalledWith('es');
    const trigger = screen.getByTestId('language-trigger');
    expect(trigger).toHaveAttribute('aria-busy', 'true');
    expect(esOption).toHaveAttribute('aria-disabled', 'true');
    // Not the native `disabled` attribute: it would blur the option a keyboard user just
    // activated, straight to <body>, with nothing to return focus afterwards.
    expect(esOption).not.toBeDisabled();
    expect(esOption).toHaveFocus();

    // Clicking again while a switch is in flight must not start a second one.
    await user.click(esOption);
    expect(setLocale).toHaveBeenCalledTimes(1);

    gate.resolve();
    await gate.promise;
    await fixture.whenStable();

    expect(trigger).toHaveAttribute('aria-busy', 'false');
    expect(esOption).not.toHaveAttribute('aria-disabled');
  });

  it('does not fetch anything for the already-active locale', async () => {
    const user = userEvent.setup();
    const { fixture } = await renderNavigated();
    const translations = fixture.debugElement.injector.get(EtymaI18n);
    const setLocale = vi.spyOn(translations, 'setLocale');

    await user.click(screen.getByTestId('language-trigger'));
    const enOption = await screen.findByTestId('language-option-en');
    await user.click(enOption);
    await fixture.whenStable();

    expect(setLocale).not.toHaveBeenCalled();
  });

  it('waits for the first navigation, so a redirect still running cannot undo the switch', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(LanguageSwitcher, { providers: [provideRouter([])] });
    // As during hydration: the page is on screen, the router's first navigation is not done.
    const router = fixture.debugElement.injector.get(Router);
    router.navigated = false;
    const translations = fixture.debugElement.injector.get(EtymaI18n);
    const setLocale = vi.spyOn(translations, 'setLocale').mockResolvedValue();

    await user.click(screen.getByTestId('language-trigger'));
    await user.click(await screen.findByTestId('language-option-es'));
    await fixture.whenStable();
    expect(setLocale).not.toHaveBeenCalled();
    expect(screen.getByTestId('language-trigger')).toHaveAttribute('aria-busy', 'true');

    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(setLocale).toHaveBeenCalledWith('es');
  });
});
