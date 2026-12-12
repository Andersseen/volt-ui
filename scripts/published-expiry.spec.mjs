import { describe, expect, it } from 'vitest';
import { exceptionState } from './lib/published-expiry.mjs';

describe('published exceptions', () => {
  it('stands while the capability is unpublished and its subject fails', () => {
    expect(exceptionState({ released: false, works: false })).toBe('valid');
  });

  it('expires when the release arrives and the subject works (1.6.0, COMBOBOX_VIRTUAL_USAGE)', () => {
    expect(exceptionState({ released: true, works: true })).toBe('expired');
  });

  it('is wrong when the subject works without the capability being published', () => {
    expect(exceptionState({ released: false, works: true })).toBe('wrong');
  });

  it('is wrong when the capability is published and the subject still fails', () => {
    expect(exceptionState({ released: true, works: false })).toBe('wrong');
  });
});
