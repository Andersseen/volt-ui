import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminDashboardLayout } from '../../../layouts/admin-dashboard/admin-dashboard';
import { LayoutShowcase } from '../../../components/layout-showcase';
import { layoutBySlug } from '../../../lib/layouts-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../layouts/admin-dashboard/admin-dashboard.ts?raw';

@Component({
  selector: 'app-docs-layout-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LayoutShowcase, AdminDashboardLayout],
  template: `
    <app-layout-showcase [layout]="layout" [code]="code">
      <app-admin-dashboard-layout />
    </app-layout-showcase>
  `,
})
export default class DocsLayoutAdminDashboard {
  protected readonly layout = layoutBySlug('admin-dashboard');
  protected readonly code = toConsumerSource(source);
}
