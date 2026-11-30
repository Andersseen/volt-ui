import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeader } from '../../blocks/page-header/page-header';
import { DataTableRecipe } from '../../patterns/data-table/data-table';

/**
 * Invoices page: the page header over the data-table pattern, which owns sort, filter, pagination
 * and the loading, empty, no-match and error states. Connect your own data by passing
 * `[fetch]="yourFetch"` (a `(query) => Promise<InvoicePage>`).
 */
@Component({
  selector: 'app-admin-invoices',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, DataTableRecipe],
  host: { class: 'block space-y-6' },
  template: `
    <app-page-header
      title="Invoices"
      description="Every invoice in the workspace, sortable and filterable."
      [breadcrumbs]="[]"
      [primary]="null"
      [secondary]="[]"
    />
    <app-data-table-recipe [pageSize]="5" />
  `,
})
export class AdminInvoices {}
