import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltBadge } from 'volt';

@Component({
  selector: 'app-badge-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltBadge],
  templateUrl: './badge.demo.html',
})
export class BadgeDemo {}
