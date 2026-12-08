import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { BackendDemo } from '../../components/demo/backend-demo';
import { DEMO_CONTEXT } from '../../components/demo/demo-context';
import { CheckboxPlaygroundStage } from './checkbox-playground.stage';

/**
 * The controls set `checked` and `indeterminate`; activating the checkbox changes the preview's own
 * copy and reports it through the two outputs, exactly as a consumer's `[(checked)]` would see it.
 * The stage that renders it runs on the headless backend the visitor picked.
 */
@Component({
  selector: 'app-checkbox-playground',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  providers: [{ provide: DEMO_CONTEXT, useExisting: forwardRef(() => CheckboxPlayground) }],
  template: `<app-backend-demo name="checkbox-playground.stage" [host]="stage" />`,
})
export class CheckboxPlayground {
  readonly checked = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly indeterminate = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly checkedChange = output<boolean>();
  readonly indeterminateChange = output<boolean>();

  readonly isChecked = linkedSignal(() => this.checked());
  readonly isIndeterminate = linkedSignal(() => this.indeterminate());
  readonly ariaChecked = computed(() =>
    this.isIndeterminate() ? 'mixed' : String(this.isChecked())
  );

  protected readonly stage = CheckboxPlaygroundStage;

  onChecked(value: boolean): void {
    this.isChecked.set(value);
    this.checkedChange.emit(value);
  }

  onIndeterminate(value: boolean): void {
    this.isIndeterminate.set(value);
    this.indeterminateChange.emit(value);
  }
}
