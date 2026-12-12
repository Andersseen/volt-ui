/**
 * Keeps Option+Tab (Alt+Tab) inside a modal panel.
 *
 * ng-primitives' focus trap ignores Tab while Alt is held, but in Safari and WebKit that is how a
 * keyboard reaches buttons and links, so focus could leave the dialog from its last control and
 * stayed on the first one going back. Only this combination is handled, only at the two ends, so the
 * primitive's trap stays the one that handles Tab. Remove once it wraps with Alt held.
 */
export function wrapAltTab(event: KeyboardEvent): void {
  if (event.key !== 'Tab' || !event.altKey || event.ctrlKey || event.metaKey) return;
  const panel = event.currentTarget as HTMLElement;
  const stops = Array.from(panel.querySelectorAll<HTMLElement>(TAB_STOPS)).filter(isTabStop);
  const current = panel.ownerDocument.activeElement;
  if (!stops.length || !current) return;

  const [first, last] = [stops[0]!, stops[stops.length - 1]!];
  const target = event.shiftKey
    ? follows(current, first)
      ? null
      : last
    : follows(last, current)
      ? null
      : first;
  if (!target) return;
  event.preventDefault();
  target.focus();
}

const TAB_STOPS =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]';

function isTabStop(element: HTMLElement): boolean {
  if (element.tabIndex < 0 || element.matches(':disabled') || element.closest('[inert]')) {
    return false;
  }
  // jsdom has no layout and no `checkVisibility`.
  return element.checkVisibility?.({ visibilityProperty: true }) ?? true;
}

const follows = (node: Element, reference: Element): boolean =>
  (reference.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
