import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltSkeleton } from 'volt';

@Component({
  selector: 'app-skeleton-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltSkeleton],
  templateUrl: './skeleton.demo.html',
})
export class SkeletonDemo {}
