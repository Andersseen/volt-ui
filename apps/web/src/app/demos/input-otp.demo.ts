import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltInputOtp } from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-input-otp-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltInputOtp],
  templateUrl: './input-otp.demo.html',
})
export class InputOtpDemo {
  readonly codeValue = preserved('codeValue', '');
}
