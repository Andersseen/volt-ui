import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  model,
} from '@angular/core';
import { BackendDemo } from '../../components/demo/backend-demo';
import { DEMO_CONTEXT } from '../../components/demo/demo-context';
import { InputPlaygroundStage } from './input-playground.stage';

/** The values VoltInput's `size` and `state` accept (see its API reference). */
export const INPUT_SIZES = ['sm', 'md', 'lg'] as const;
export const INPUT_STATES = ['default', 'success', 'error'] as const;

/**
 * Doqs binds the controls to these inputs; `valueChange` is what the event log shows. The stage
 * that renders them runs on the headless backend the visitor picked.
 */
@Component({
  selector: 'app-input-playground',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  providers: [{ provide: DEMO_CONTEXT, useExisting: forwardRef(() => InputPlayground) }],
  template: `<app-backend-demo name="input-playground.stage" [host]="stage" />`,
})
export class InputPlayground {
  readonly size = input<(typeof INPUT_SIZES)[number]>('md');
  readonly state = input<(typeof INPUT_STATES)[number]>('default');
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly placeholder = input('you@example.com');
  readonly value = model('');

  protected readonly stage = InputPlaygroundStage;
}
