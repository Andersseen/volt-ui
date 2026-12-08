import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltEmptyState,
  VoltEmptyStateDescription,
  VoltEmptyStateTitle,
  VoltNativeButton,
} from 'volt';

@Component({
  selector: 'app-empty-state-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltEmptyState, VoltEmptyStateTitle, VoltEmptyStateDescription, VoltNativeButton],
  templateUrl: './empty-state.demo.html',
})
export class EmptyStateDemo {}
