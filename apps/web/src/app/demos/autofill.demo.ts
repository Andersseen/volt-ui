import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltAutofill } from 'volt';

@Component({
  selector: 'app-autofill-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltAutofill],
  templateUrl: './autofill.demo.html',
})
export class AutofillDemo {
  readonly autofilled = signal(false);
}
