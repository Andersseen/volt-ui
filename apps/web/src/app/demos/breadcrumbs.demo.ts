import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltBreadcrumbs,
  VoltBreadcrumbList,
  VoltBreadcrumbItem,
  VoltBreadcrumbLink,
  VoltNativeBreadcrumbLink,
  VoltBreadcrumbPage,
  VoltBreadcrumbSeparator,
} from 'volt';

@Component({
  selector: 'app-breadcrumbs-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltBreadcrumbs,
    VoltBreadcrumbList,
    VoltBreadcrumbItem,
    VoltBreadcrumbLink,
    VoltNativeBreadcrumbLink,
    VoltBreadcrumbPage,
    VoltBreadcrumbSeparator,
  ],
  templateUrl: './breadcrumbs.demo.html',
})
export class BreadcrumbsDemo {}
