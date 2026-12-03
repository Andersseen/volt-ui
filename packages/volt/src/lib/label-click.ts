import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, inject } from '@angular/core';

/**
 * Runs `before` just before a click on the `<label for>` of `controlId` focuses that control, so a
 * control that reacts to focus (a combobox opens its list) can tell a label click apart. It listens
 * in the capture phase, ahead of the label's own handler. Browser only; call from a constructor.
 */
export function onLabelClick(controlId: () => string, before: () => void): void {
  const document = inject(DOCUMENT);
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const listener = (event: Event) => {
      const label = (event.target as Element | null)?.closest?.('label');
      if (label && label.getAttribute('for') === controlId()) before();
    };
    document.addEventListener('click', listener, true);
    destroyRef.onDestroy(() => document.removeEventListener('click', listener, true));
  });
}
