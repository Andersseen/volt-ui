import { CSP_NONCE, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

/**
 * Adds a `<style id>` to the document head once, from a constructor or field initializer. Headless
 * engines that rely on a few lines of CSS to observe the browser (autofill detection) use this
 * instead of asking every consumer to import a stylesheet: it works the same in package and copy
 * mode, on the server (the rule is serialized with the page, and the browser finds it by id) and
 * under a CSP nonce. Call from an injection context.
 */
export function addVoltStyle(id: string, css: string): void {
  const document = inject(DOCUMENT);
  const nonce = inject(CSP_NONCE, { optional: true });
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  if (nonce) style.setAttribute('nonce', nonce);
  style.textContent = css;
  document.head.appendChild(style);
}
