import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltInputOtp } from 'volt';

@Component({
  selector: 'app-input-otp-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltInputOtp],
  templateUrl: './input-otp.demo.html',
})
export class InputOtpDemo {
  readonly codeValue = signal('');
}
