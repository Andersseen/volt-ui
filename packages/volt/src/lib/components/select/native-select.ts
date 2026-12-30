import { booleanAttribute, Directive, input, type AfterContentChecked } from '@angular/core';
import { NgpNativeSelect, provideNativeSelectState } from 'ng-primitives/select';
import { injectFormControlState, injectReplacementCheck } from '../../form-control-state';
import { syncNgpControlStatus } from '../../ngp-control-status';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

@Directive({
  selector: 'select[voltNativeSelect]',
  standalone: true,
  // `id` is exposed so a consumer's id reaches the primitive: unexposed, its generated id replaced
  // `id="fruit"` and `<label for="fruit">` named nothing.
  hostDirectives: [
    { directive: NgpNativeSelect, inputs: ['ngpNativeSelectDisabled: disabled', 'id'] },
  ],
  providers: [provideNativeSelectState()],
  host: {
    '[class]': 'classes()',
  },
})
export class VoltNativeSelect implements AfterContentChecked {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'flex h-control-md w-full cursor-pointer rounded-md border-(length:--volt-control-border-width) border-input bg-background px-inset-sm py-2 text-sm text-foreground transition-colors focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      this.class()
    )
  );

  private readonly formControlState = injectFormControlState();
  private readonly checkReplacement = injectReplacementCheck(this.formControlState.directive);

  constructor() {
    syncNgpControlStatus(this.formControlState, this.disabled);
  }

  ngAfterContentChecked(): void {
    this.checkReplacement();
  }
}
