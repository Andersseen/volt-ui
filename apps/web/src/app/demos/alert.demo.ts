import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltAlert, VoltAlertDescription, VoltAlertTitle, VoltNativeButton } from 'volt';

@Component({
  selector: 'app-alert-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltAlert, VoltAlertTitle, VoltAlertDescription, VoltNativeButton],
  templateUrl: './alert.demo.html',
})
export class AlertDemo {}
