import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { normalizeHex, ThemeTokenField } from './theme-token-field';

const FIELD = {
  key: 'primary',
  labelKey: 'themeStudio.tokens.primary.label',
  descriptionKey: 'themeStudio.tokens.primary.description',
} as const;

async function setup() {
  const changed = vi.fn();
  await render(ThemeTokenField, {
    inputs: { field: FIELD as never, value: '#112233', preset: '#112233', idPrefix: 'light' },
    on: { changed },
  });
  const input = screen.getByRole('textbox') as HTMLInputElement;
  return { changed, input, user: userEvent.setup() };
}

describe('theme token HEX field', () => {
  it('normalizes complete colours and rejects everything else', () => {
    expect(normalizeHex(' AABBCC ')).toBe('#aabbcc');
    expect(normalizeHex('#AaBbCc')).toBe('#aabbcc');
    for (const raw of ['', '#abc', '#12345', '#1234567', 'red', '##112233']) {
      expect(normalizeHex(raw), raw).toBeNull();
    }
  });

  it('says nothing while typing, then reports an invalid draft on leaving', async () => {
    const { changed, input, user } = await setup();

    await user.clear(input);
    await user.type(input, '#12zz');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');

    await user.tab();

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/#12zz/);
    expect(input).toHaveAccessibleDescription(/#112233/);
    expect(input).toHaveValue('#12zz');
    expect(changed).not.toHaveBeenCalled();
  });

  it('clears the error as soon as the draft is a colour again', async () => {
    const { changed, input, user } = await setup();
    await user.clear(input);
    await user.tab();
    expect(input).toHaveAttribute('aria-invalid', 'true');

    await user.click(input);
    await user.type(input, '445566');

    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(changed).toHaveBeenLastCalledWith('#445566');
  });

  it('brings the committed colour back on Escape', async () => {
    const { input, user } = await setup();
    await user.clear(input);
    await user.type(input, 'nope{Escape}');

    expect(input).toHaveValue('#112233');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });
});
