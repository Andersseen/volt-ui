import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { TABLE_USAGE } from '../../../../lib/snippets/usage';
import { TABLE_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { TableDemo } from '../../../../demos/table.demo';

@Component({
  selector: 'app-table-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  templateUrl: './table.component.html',
})
export default class TablePage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly tableApi = TABLE_API;
  readonly tableUsage = TABLE_USAGE;

  protected readonly demoHost = TableDemo;
}
