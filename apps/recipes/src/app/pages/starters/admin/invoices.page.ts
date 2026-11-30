import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminInvoices } from '../../../starters/admin-starter/admin-invoices';

/** A page of the admin starter preview, rendered by the starter's own shell. */
@Component({
  selector: 'app-starter-admin-invoices-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdminInvoices],
  template: `<app-admin-invoices />`,
})
export default class StarterAdminInvoicesPage {}
