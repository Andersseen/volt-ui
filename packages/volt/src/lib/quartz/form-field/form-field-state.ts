import {
  computed,
  effect,
  inject,
  Injectable,
  Injector,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { trackControl, type VoltControlStatus } from '../../form-control-state';

export type { VoltControlStatus };

/** The `data-*` status hooks the Volt classes and consumers style a form field's parts with. */
export function statusAttributes(status: VoltControlStatus | null): Record<string, string | null> {
  const flag = (value: boolean | null | undefined) => (value ? '' : null);
  return {
    'data-invalid': flag(status?.invalid),
    'data-valid': flag(status?.valid),
    'data-touched': flag(status?.touched),
    'data-pristine': flag(status?.pristine),
    'data-dirty': flag(status?.dirty),
    'data-pending': flag(status?.pending),
    'data-disabled': flag(status?.disabled),
  };
}

/*
 * The registry behind `volt-form-field` in the Quartz entry point.
 *
 * Quartz Headless's form field discovers its label, description and error parts with content
 * queries, so it only sees `qzFormField*` directives written directly in the consumer's template —
 * not the `<label>` / `<span>` that `volt-label`, `volt-hint` and `volt-error` render inside their
 * own templates. Volt's contract (the parts are components) therefore keeps its own registry here,
 * with the semantics of the ng-primitives backend: the control is labelled by every label and
 * described by every hint and every failing error; the most recently registered control is the
 * field's control; the field's status is that control's Forms status.
 */
@Injectable()
export class VoltFormFieldState {
  private readonly injector = inject(Injector);

  readonly labels = signal<readonly string[]>([]);
  readonly descriptions = signal<readonly string[]>([]);
  private readonly registrations = signal<readonly { id: string; control: NgControl | null }[]>([]);

  /** The id of the field's control, the target of its labels' `for`. */
  readonly formControl = computed(() => this.registrations().at(-1)?.id ?? null);
  private readonly ngControl = computed(() => this.registrations().at(-1)?.control ?? null);
  private readonly tracked = trackControl(this.ngControl, this.injector);
  readonly status = this.tracked.status;
  /** Keys of the failing validators. */
  readonly errors = computed(() => Object.keys(this.tracked.errors() ?? {}));
  /** `true` / `false` with a Forms control, `null` without one (then an error is shown as-is). */
  readonly invalid = computed(() => this.status().invalid);

  setFormControl(id: string, control: NgControl | null): void {
    const others = untracked(this.registrations).filter(r => r.id !== id);
    this.registrations.set([...others, { id, control }]);
  }

  removeFormControl(id: string): void {
    this.registrations.update(current => current.filter(r => r.id !== id));
  }

  addLabel(id: string): void {
    if (!untracked(this.labels).includes(id)) this.labels.update(list => [...list, id]);
  }

  removeLabel(id: string): void {
    this.labels.update(list => list.filter(l => l !== id));
  }

  addDescription(id: string): void {
    if (!untracked(this.descriptions).includes(id)) this.descriptions.update(list => [...list, id]);
  }

  removeDescription(id: string): void {
    this.descriptions.update(list => list.filter(d => d !== id));
  }
}

/** The surrounding `volt-form-field`'s registry, or `null` outside one. */
export function injectVoltFormField(): VoltFormFieldState | null {
  return inject(VoltFormFieldState, { optional: true });
}

/**
 * Registers a native control with the surrounding form field (if any) and returns what its element
 * must carry: the `aria-labelledby` / `aria-describedby` lists and its own Forms status hooks.
 * Call from a control component's constructor; `id` is the native element's id.
 */
export function injectVoltFormControl(id: () => string): {
  readonly field: VoltFormFieldState | null;
  readonly labelledBy: Signal<string | null>;
  readonly describedBy: Signal<string | null>;
  readonly status: Signal<VoltControlStatus>;
  readonly directive: Signal<NgControl | null>;
} {
  const field = injectVoltFormField();
  const injector = inject(Injector);
  const control = signal<NgControl | null>(null);
  // Read in an effect, not at construction: the NgControl on the host is created after its value
  // accessor. Effects also run during server rendering, so the server HTML is already wired.
  effect(onCleanup => {
    const current = id();
    untracked(() => {
      const ngControl = injector.get(NgControl, null);
      control.set(ngControl);
      field?.setFormControl(current, ngControl);
    });
    onCleanup(() => field?.removeFormControl(current));
  });
  const { status } = trackControl(control, injector);
  return {
    field,
    labelledBy: computed(() => {
      const labels = field?.labels() ?? [];
      return labels.length ? labels.join(' ') : null;
    }),
    describedBy: computed(() => {
      const descriptions = field?.descriptions() ?? [];
      return descriptions.length ? descriptions.join(' ') : null;
    }),
    status,
    directive: control.asReadonly(),
  };
}
