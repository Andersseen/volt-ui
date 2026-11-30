import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminOverview } from '../../../starters/admin-starter/admin-overview';

/** A page of the admin starter preview, rendered by the starter's own shell. */
@Component({
  selector: 'app-starter-admin-overview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdminOverview],
  template: `<app-admin-overview />`,
})
export default class StarterAdminOverviewPage {}
