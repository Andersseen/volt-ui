import { afterRenderEffect, ElementRef, inject, isDevMode } from '@angular/core';

/** What the warning reads from the select an option belongs to. */
interface SelectShowingValues<T> {
  value(): unknown;
  showsValueAsText(): boolean;
  compareWith(): (a: T, b: T) => boolean;
}

const warned = new WeakSet<object>();

/**
 * Development-mode hint for a `volt-select` without `displayWith`: once the selected option renders,
 * its text can be compared with what the trigger shows. `value="es"` with an option that reads
 * "España" leaves "es" in the trigger. One warning per select; nothing is changed.
 */
export function warnOnValueShownForLabel<T>(
  select: SelectShowingValues<T> | null,
  optionValue: () => unknown
): void {
  if (!isDevMode() || !select) return;
  const option = inject<ElementRef<Element>>(ElementRef).nativeElement;
  afterRenderEffect(() => {
    const value = optionValue();
    const selected = select.value();
    if (selected === undefined || selected === null || warned.has(select)) return;
    // A custom `displayWith` is the consumer's answer to this, whatever it returns.
    if (!select.showsValueAsText()) return;
    const same = select.compareWith();
    const isSelected = (Array.isArray(selected) ? selected : [selected]).some(entry =>
      same(value as T, entry as T)
    );
    if (!isSelected) return;
    const label = option.textContent?.trim();
    const shown = String(value);
    if (!label || label === shown.trim()) return;
    warned.add(select);
    console.warn(
      `[volt-select] The trigger shows the value "${shown}", but the selected option reads "${label}". ` +
        `Pass displayWith to show the label, e.g. [displayWith]="labelOf" with labelOf = (value) => …`,
      option.closest('volt-select') ?? option
    );
  });
}
