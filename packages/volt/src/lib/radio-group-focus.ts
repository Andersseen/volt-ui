/**
 * A `radiogroup` is not focusable, so a click on its form-field label would focus nothing. The group
 * takes `tabindex="-1"` inside a field and passes the focus it receives to the radio that Tab would
 * reach: the one with the tab stop, else the checked one, else the first enabled one. Nothing is
 * selected: ng-primitives selects a radio whenever it receives focus, so this one `focus` event is
 * stopped on its way down, before the radio's own listener.
 */
export function focusRadioFromGroup(event: FocusEvent): void {
  const group = event.currentTarget as HTMLElement;
  if (event.target !== group) return;
  const radio = ['[tabindex="0"]', '[aria-checked="true"]', '']
    .map(state => group.querySelector<HTMLElement>(`[role="radio"]${state}:not([disabled])`))
    .find(Boolean);
  if (!radio) return;
  const hold = (focus: Event) => focus.stopPropagation();
  group.addEventListener('focus', hold, true);
  radio.focus({ preventScroll: true });
  group.removeEventListener('focus', hold, true);
}
