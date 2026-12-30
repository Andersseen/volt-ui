import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/*
 * Quartz-entry `volt-search`: same contract as the ng-primitives one. Quartz Headless has no search
 * primitive and the behaviour is small, so it is Volt's own: `data-empty` on the host while the
 * field is empty, Escape clears it (and is not passed on to a surrounding dialog or menu), and the
 * clear button follows the field's disabled / read-only state. The projected `<input>` is the one
 * the search reads; Forms and bindings that write it without an event are re-read after each render.
 */
@Component({
  selector: 'volt-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-empty]': "empty() ? '' : null",
    '(input)': 'read()',
    '(keydown)': 'onKeydown($event)',
  },
  template: `<ng-content />`,
})
export class VoltSearch {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() => cn('relative block w-full', this.class()));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly value = signal('');
  /** The field is disabled or read-only: nothing to clear by hand, so nothing to clear here. */
  readonly locked = signal(false);
  readonly empty = computed(() => this.value() === '');

  constructor() {
    afterEveryRender({ read: () => this.read() });
  }

  /** Empties the field and notifies its listeners and Forms, as typing would. */
  clear(): boolean {
    const field = this.field();
    if (!field || field.disabled || field.readOnly || field.value === '') return false;
    field.value = '';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  protected read(): void {
    const field = this.field();
    if (!field) return;
    this.value.set(field.value);
    this.locked.set(field.disabled || field.readOnly);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // An Escape that clears text must not also close the dialog or menu around the field.
    if (event.key === 'Escape' && this.clear()) event.stopPropagation();
  }

  private field(): HTMLInputElement | null {
    return this.host.querySelector('input');
  }
}
