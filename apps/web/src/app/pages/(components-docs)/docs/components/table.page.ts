import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltTable,
  VoltTableHeader,
  VoltTableBody,
  VoltTableRow,
  VoltTableHead,
  VoltTableCell,
  VoltTableCaption,
} from 'volt';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TABLE_USAGE } from '../../../../lib/snippets/usage';
import { TABLE_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';

@Component({
  selector: 'app-table-demo',
  standalone: true,
  imports: [
    ComponentSourceViewer,
    VoltTable,
    VoltTableHeader,
    VoltTableBody,
    VoltTableRow,
    VoltTableHead,
    VoltTableCell,
    VoltTableCaption,
    CodePanel,
    ApiReference,
  ],
  templateUrl: './table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class TableDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly tableApi = TABLE_API;
  readonly tableUsage = TABLE_USAGE;
}
