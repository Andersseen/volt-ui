import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CodePanel } from '@shared/components/code-panel';
import { ApiReference } from '../../../../components/api-reference';
import { INPUT_OTP_SNIPPET } from '../../../../lib/snippets/index';
import { INPUT_OTP_USAGE } from '../../../../lib/snippets/usage';
import { INPUT_OTP_API } from '../../../../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { ComponentSourceViewer } from '../../../../components/component-source';
import { BackendDemo } from '../../../../components/demo/backend-demo';
import { InputOtpDemo } from '../../../../demos/input-otp.demo';

@Component({
  selector: 'app-input-otp-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer, CodePanel, ApiReference, BackendDemo],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-foreground">
          {{ t('components.inputOtp.title') }}
        </h1>
        <p class="text-base text-muted-foreground mt-2">
          {{ t('components.inputOtp.description') }}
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
        <app-backend-demo name="input-otp" [host]="demoHost" />
      </app-code-panel>
      <!-- API Reference -->
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">{{ t('ui.api.title') }}</h2>
        <app-api-reference [data]="inputOtpApi" />
      </div>

      <app-component-source name="input-otp" />
    </div>
  `,
})
export default class InputOtpPage {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly inputOtpApi = INPUT_OTP_API;
  readonly code = INPUT_OTP_SNIPPET;
  readonly usage = INPUT_OTP_USAGE;

  protected readonly demoHost = InputOtpDemo;
}
