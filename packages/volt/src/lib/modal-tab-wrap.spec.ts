import { afterEach, describe, expect, it } from 'vitest';
import { wrapAltTab } from './modal-tab-wrap';

/** Where Alt+Tab goes at the ends of a modal panel; the browser proof is in `e2e/contracts`. */
describe('wrapAltTab', () => {
  afterEach(() => document.body.replaceChildren());

  function panel(html: string): HTMLElement {
    const element = document.createElement('div');
    element.innerHTML = html;
    element.addEventListener('keydown', wrapAltTab);
    document.body.append(element);
    return element;
  }

  function press(from: string, init: KeyboardEventInit): boolean {
    const source = document.querySelector<HTMLElement>(from)!;
    source.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
      ...init,
    });
    source.dispatchEvent(event);
    return event.defaultPrevented;
  }

  const CONTROLS = `
    <button id="first">First</button>
    <a id="middle" href="#x">Middle</a>
    <button id="last">Last</button>
    <button disabled>Disabled</button>
    <button tabindex="-1">Skipped</button>
    <div inert><button>Inert</button></div>`;

  it('wraps from the last tab stop to the first, ignoring what Tab cannot reach', () => {
    panel(CONTROLS);
    expect(press('#last', { altKey: true })).toBe(true);
    expect(document.activeElement?.id).toBe('first');
  });

  it('wraps backwards from the first tab stop to the last', () => {
    panel(CONTROLS);
    expect(press('#first', { altKey: true, shiftKey: true })).toBe(true);
    expect(document.activeElement?.id).toBe('last');
  });

  it('leaves the middle of the panel, plain Tab and other chords to the browser', () => {
    panel(CONTROLS);
    expect(press('#middle', { altKey: true })).toBe(false);
    expect(press('#last', {})).toBe(false);
    expect(press('#last', { altKey: true, ctrlKey: true })).toBe(false);
  });

  it('does nothing in a panel with no tab stop', () => {
    const element = panel('<span id="text" tabindex="-1">Only text</span>');
    expect(press('#text', { altKey: true })).toBe(false);
    expect(element.contains(document.activeElement)).toBe(true);
  });
});
