import {
  afterRenderEffect,
  Directive,
  ElementRef,
  inject,
  Injector,
  signal,
  type Signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { trackControl, type TrackedControl } from './form-control-state';

/*
 * ng-primitives reads a control's status from `NgControl` and subscribes, once, to the
 * `AbstractControl` it finds first. When the directive moves to another control its primitives keep
 * the old status, native `disabled` included. ng-primitives also accepts an `NgControl` whose status
 * getters are signals (signal-forms interop) and follows those, so Volt hands it one of that kind,
 * backed by `trackControl`. Default entry only: the Quartz entry reads `trackControl` itself.
 */

/** An `NgControl` whose status getters are signals. It has no `control`, so nobody subscribes to one. */
function reactiveNgControl({ status, errors }: TrackedControl): NgControl {
  return {
    get valid() {
      return status().valid;
    },
    get invalid() {
      return status().invalid;
    },
    get pristine() {
      return status().pristine;
    },
    get dirty() {
      return status().dirty;
    },
    get touched() {
      return status().touched;
    },
    get pending() {
      return status().pending;
    },
    get disabled() {
      return status().disabled;
    },
    get errors() {
      return errors();
    },
  } as NgControl;
}

/** `directive` as an `NgControl` ng-primitives can follow from one `AbstractControl` to the next. */
export function followNgControl(
  directive: Signal<NgControl | null>,
  injector: Injector
): NgControl {
  return reactiveNgControl(trackControl(directive, injector));
}

/**
 * On the element a primitive manages inside a Volt value accessor: the primitive injects this
 * `NgControl` in place of the one on the component's host. It matches the primitives' own attributes,
 * so a component only imports it and the DOM carries nothing new.
 */
@Directive({
  selector: '[ngpCheckbox], [ngpSwitch], [ngpInput], [ngpTextarea], [ngpSelect], [ngpCombobox]',
  providers: [
    {
      provide: NgControl,
      useFactory: () => inject(VoltControlStatus, { self: true }).ngControl,
    },
  ],
})
export class VoltControlStatus {
  private readonly directive = inject(NgControl, { skipSelf: true, optional: true });
  readonly ngControl = this.directive
    ? followNgControl(signal(this.directive), inject(Injector))
    : null;
}

/**
 * For a primitive on the same element as the Forms directive, where no other `NgControl` can be
 * provided: writes the status it keeps from the first control over again, from the current one.
 */
export function syncNgpControlStatus(
  tracked: Pick<TrackedControl, 'status'>,
  disabled: () => boolean
): void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const nativelyDisabled = 'disabled' in element;

  afterRenderEffect({
    // `read` is the phase after the one the primitive writes in; this is a write on purpose.
    read: () => {
      const status = tracked.status();
      const off = disabled() || !!status.disabled;
      const set = (name: string, value: string | null) =>
        value === null ? element.removeAttribute(name) : element.setAttribute(name, value);
      const flag = (name: string, on: boolean | null) => set(name, on ? '' : null);

      if (nativelyDisabled) flag('disabled', off);
      set('aria-invalid', status.invalid && status.touched ? 'true' : null);
      flag('data-invalid', status.invalid);
      flag('data-valid', status.valid);
      flag('data-touched', status.touched);
      flag('data-pristine', status.pristine);
      flag('data-dirty', status.dirty);
      flag('data-pending', status.pending);
      flag('data-disabled', off);
    },
  });
}
