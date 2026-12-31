import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { DATE_PICKER_SNIPPET } from '../../../../lib/snippets/index';
import { DATE_PICKER_USAGE } from '../../../../lib/snippets/usage';
import { DATE_PICKER_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { Prose } from '@shared/components/prose';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { DatePickerDemo } from '../../../../demos/date-picker.demo';

@Component({
  selector: 'app-date-picker-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo, Prose],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.datePicker.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">
          {{ t('components.datePicker.description') }}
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
        <app-backend-demo name="date-picker" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight text-foreground">
          {{ t('ui.section.usageNotes') }}
        </h2>
        <ul class="list-disc list-inside space-y-2 text-muted-foreground">
          <li><app-prose key="components.datePicker.guidance.keyboard" /></li>
          <li><app-prose key="components.datePicker.guidance.forms" /></li>
          <li><app-prose key="components.datePicker.guidance.disabled" /></li>
        </ul>
      </div>

      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="datePickerApi" />
      </div>

      <app-component-source name="date-picker" />
    </div>
  `,
})
export default class DatePickerPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly datePickerApi = DATE_PICKER_API;
  readonly code = DATE_PICKER_SNIPPET;
  readonly usage = DATE_PICKER_USAGE;

  protected readonly demoHost = DatePickerDemo;
}
