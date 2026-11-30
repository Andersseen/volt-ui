import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { forwardClassFromHost } from '../../host-forwarding';
import { injectVoltInteractions } from '../../interactions';
import { cn } from '../../utils';
import { BREADCRUMB_LINK_CLASSES } from './breadcrumbs-link-variants';

@Component({
  selector: 'volt-breadcrumb-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a #link [href]="href()" [class]="classes()">
      <ng-content />
    </a>
  `,
})
export class VoltBreadcrumbLink {
  readonly href = input<string>('#');
  readonly class = input<string>('');

  protected readonly classes = computed(() => cn(BREADCRUMB_LINK_CLASSES, this.class()));

  private readonly link = viewChild.required<ElementRef<HTMLAnchorElement>>('link');

  constructor() {
    forwardClassFromHost();
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      element: () => this.link().nativeElement,
    });
  }
}
