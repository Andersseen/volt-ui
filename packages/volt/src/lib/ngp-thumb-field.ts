import {
  afterRenderEffect,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  Renderer2,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { injectFormFieldState } from 'ng-primitives/form-field';
import { forwardDescribedBy } from './host-forwarding';
import { followNgControl } from './ngp-control-status';

/**
 * Moves a slider's form-field wiring from its host to its thumbs (ng-primitives backend).
 * ng-primitives registers and labels the host, which has no role and cannot take focus; the thumbs
 * are the `role="slider"` elements, so the field's label targets `thumbId` and they carry the
 * references. Call from the slider's constructor.
 */
export function injectNgpThumbField(
  thumbId: string,
  consumerDescribedBy: () => string | null | undefined
): {
  readonly labelledBy: Signal<string | null>;
  readonly describedBy: Signal<string | null>;
} {
  const formField = injectFormFieldState({ optional: true });
  const injector = inject(Injector);
  const renderer = inject(Renderer2);
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  forwardDescribedBy(
    consumerDescribedBy,
    () => undefined,
    () => formField()
  );

  // Created after the host directive's own registration, so the thumb is the field's control.
  effect(onCleanup => {
    const field = formField();
    if (!field) return;
    untracked(() => {
      const directive = injector.get(NgControl, null);
      field.setFormControl(thumbId, directive && followNgControl(signal(directive), injector));
    });
    onCleanup(() => untracked(() => field.removeFormControl(thumbId)));
  });

  const join = (ids: readonly string[] | undefined) => ids?.join(' ') || null;
  const labelledBy = computed(() => join(formField()?.labels()));
  const describedBy = computed(() =>
    formField() ? join(formField()?.descriptions()) : consumerDescribedBy() || null
  );

  // ng-primitives writes both on the host in the earlier `mixedReadWrite` phase.
  afterRenderEffect({
    read: () => {
      if (!formField()) return;
      labelledBy();
      describedBy();
      renderer.removeAttribute(host, 'aria-labelledby');
      renderer.removeAttribute(host, 'aria-describedby');
    },
  });

  return { labelledBy, describedBy };
}
