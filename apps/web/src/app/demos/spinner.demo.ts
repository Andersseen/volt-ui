import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltNativeButton, VoltSpinner } from 'volt';

@Component({
  selector: 'app-spinner-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSpinner, VoltNativeButton],
  templateUrl: './spinner.demo.html',
})
export class SpinnerDemo {}
