import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { FILE_UPLOAD_SNIPPET } from '../../../../lib/snippets/index';
import { FILE_UPLOAD_USAGE } from '../../../../lib/snippets/usage';
import { FILE_UPLOAD_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { FileUploadDemo } from '../../../../demos/file-upload.demo';

@Component({
  selector: 'app-file-upload-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.fileUpload.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">
          {{ t('components.fileUpload.description') }}
        </p>
      </div>
      <div class="w-full h-px bg-border"></div>
      <app-code-panel
        distribution
        [showModeToggle]="false"
        [title]="t('ui.codePanel.usage')"
        [code]="usage"
        [tabbed]="true"
      >
        <app-backend-demo name="file-upload" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="fileUploadApi" />
      </div>

      <app-component-source name="file-upload" />
    </div>
  `,
})
export default class FileUploadPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly fileUploadApi = FILE_UPLOAD_API;
  readonly code = FILE_UPLOAD_SNIPPET;
  readonly usage = FILE_UPLOAD_USAGE;

  protected readonly demoHost = FileUploadDemo;
}
