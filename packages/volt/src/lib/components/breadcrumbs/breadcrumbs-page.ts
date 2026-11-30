import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';

@Component({
  selector: 'volt-breadcrumb-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span aria-current="page" [class]="classes()">
      <ng-content />
    </span>
  `,
})
export class VoltBreadcrumbPage {
  readonly class = input<string>('');

  protected readonly classes = computed(() => cn('font-normal text-foreground', this.class()));

  constructor() {
    forwardClassFromHost();
  }
}
