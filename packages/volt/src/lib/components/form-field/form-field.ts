import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  Injector,
  input,
  type AfterContentChecked,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { ngpFormField, provideFormFieldState } from 'ng-primitives/form-field';
import { injectReplacementCheck } from '../../form-control-state';
import { followNgControl } from '../../ngp-control-status';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Component({
  selector: 'volt-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideFormFieldState()],
  host: {
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltFormField implements AfterContentChecked {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('space-y-stack w-full block', this.class())
  );

  private readonly ngControl = contentChild(NgControl, { descendants: true });
  private readonly followed = followNgControl(
    computed(() => this.ngControl() ?? null),
    inject(Injector)
  );
  private readonly checkReplacement = injectReplacementCheck(this.ngControl);

  constructor() {
    // What the `NgpFormField` directive does, with an `NgControl` that can move to another control:
    // the directive would keep reporting the status of the first one.
    ngpFormField({ ngControl: computed(() => (this.ngControl() ? this.followed : undefined)) });
  }

  ngAfterContentChecked(): void {
    this.checkReplacement();
  }
}
