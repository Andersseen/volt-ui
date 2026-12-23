import {
  computed,
  effect,
  inject,
  Injector,
  signal,
  untracked,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import {
  NgControl,
  ValueChangeEvent,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';

/** Forms status of a control: `null` while there is no Forms control to read it from. */
export interface VoltControlStatus {
  readonly valid: boolean | null;
  readonly invalid: boolean | null;
  readonly pristine: boolean | null;
  readonly dirty: boolean | null;
  readonly touched: boolean | null;
  readonly pending: boolean | null;
  readonly disabled: boolean | null;
}

const NO_STATUS: VoltControlStatus = {
  valid: null,
  invalid: null,
  pristine: null,
  dirty: null,
  touched: null,
  pending: null,
  disabled: null,
};
const STATUS_KEYS = Object.keys(NO_STATUS) as (keyof VoltControlStatus)[];

/**
 * One `NgControl` directive can move to another `AbstractControl`: `[formControl]="current()"`,
 * another `[formGroup]`, `group.setControl()`, a reordered `FormArray`. Angular announces that with
 * no event and no signal; the only thing it does is set the value accessor up again. The accessor
 * reports it here, and everyone reading that directive's status reconnects.
 */
const replacements = new WeakMap<NgControl, WritableSignal<number>>();

function replacementsOf(directive: NgControl): WritableSignal<number> {
  let count = replacements.get(directive);
  if (!count) replacements.set(directive, (count = signal(0)));
  return count;
}

/** Tells every reader of `directive`'s status that its `AbstractControl` may be another one now. */
export function notifyControlReplaced(directive: NgControl): void {
  untracked(() => replacementsOf(directive).update(count => count + 1));
}

export interface TrackedControl {
  readonly status: Signal<VoltControlStatus>;
  readonly errors: Signal<ValidationErrors | null>;
}

/**
 * The status of the `AbstractControl` that `directive` has now, as signals. Exactly one control is
 * subscribed to at a time: it is released when the directive moves to another one and when
 * `injector` is destroyed.
 */
export function trackControl(
  directive: Signal<NgControl | null>,
  injector: Injector
): TrackedControl {
  // The status flags are not signals. Bumping this on the control's events is what lets an OnPush
  // component render a change made outside it, e.g. `form.markAllAsTouched()`.
  const version = signal(0);

  effect(
    onCleanup => {
      const current = directive();
      if (!current) return;
      replacementsOf(current)();
      const subscription = current.control?.events?.subscribe(event => {
        // Every value change is followed by its status event; none of the flags changes in between.
        if (!(event instanceof ValueChangeEvent)) version.update(count => count + 1);
      });
      onCleanup(() => subscription?.unsubscribe());
    },
    { injector }
  );

  const read = <T>(pick: (control: NgControl) => T): T | null => {
    version();
    const current = directive();
    if (!current) return null;
    replacementsOf(current)();
    return pick(current);
  };

  return {
    status: computed(
      () =>
        read(control => ({
          valid: control.valid,
          invalid: control.invalid,
          pristine: control.pristine,
          dirty: control.dirty,
          touched: control.touched,
          pending: control.pending,
          disabled: control.disabled,
        })) ?? NO_STATUS,
      { equal: (a, b) => STATUS_KEYS.every(key => a[key] === b[key]) }
    ),
    errors: computed(() => read(control => control.errors)),
  };
}

/**
 * The Forms state of the control on this element, for a value accessor's template. Call from a field
 * initializer, and call `rebind()` from `registerOnChange`: Angular calls that one each time the
 * element gets a Forms control, the first and every later one.
 */
export function injectFormControlState() {
  const injector = inject(Injector);
  const setups = signal(0);
  let found: NgControl | null = null;

  // Resolved lazily: the NgControl on this element is created after its value accessor.
  const resolve = () =>
    (found ??= untracked(() => injector.get(NgControl, null, { optional: true, self: true })));
  const directive = computed(() => {
    setups();
    return resolve();
  });
  const { status } = trackControl(directive, injector);

  return {
    directive,
    status,
    /** Invalid and touched: when assistive technology may be told. */
    invalid: (): boolean => !!status().invalid && !!status().touched,
    rebind(): void {
      untracked(() => setups.update(count => count + 1));
      const current = resolve();
      if (current) notifyControlReplaced(current);
    },
  };
}

/**
 * For a native control, whose value accessor is Angular's and cannot report a replacement. Returns
 * the check to call from `ngAfterContentChecked`, which follows every pass over the template that
 * binds the directive; a control replaced on the form itself (`group.setControl()`) is noticed
 * through its group's events.
 */
export function injectReplacementCheck(
  directive: Signal<NgControl | null | undefined>
): () => void {
  let last: { directive: NgControl; control: AbstractControl | null } | null = null;
  const check = () => {
    const current = untracked(directive);
    if (!current) {
      last = null;
      return;
    }
    const { control } = current;
    const replaced = last?.directive === current && last.control !== control;
    last = { directive: current, control };
    if (replaced) notifyControlReplaced(current);
  };

  effect(onCleanup => {
    const current = directive();
    if (!current) return;
    replacementsOf(current)();
    // The group announces the change before it moves its directives, hence the microtask.
    const group = current.control?.parent?.events?.subscribe(() => queueMicrotask(check));
    onCleanup(() => group?.unsubscribe());
  });
  return check;
}
