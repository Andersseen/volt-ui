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
import { SelectPlaygroundStage } from './select-playground.stage';

/** The list is mounted on `<body>`; the playground opts into Doqs's overlay-compatible expanded view. */
@Component({
  selector: 'app-select-playground',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  providers: [{ provide: DEMO_CONTEXT, useExisting: forwardRef(() => SelectPlayground) }],
  template: `<app-backend-demo name="select-playground.stage" [host]="stage" />`,
})
export class SelectPlayground {
  readonly placeholder = input('Choose a plan');
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly value = model<string | undefined>(undefined);

  protected readonly stage = SelectPlaygroundStage;
}
