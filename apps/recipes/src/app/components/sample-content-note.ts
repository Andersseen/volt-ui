import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VoltAlert, VoltAlertDescription } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';
import { SAMPLE_CONTENT } from '../lib/sample-content';

/** Says, above a preview and in the server HTML, that what it shows is invented. */
@Component({
  selector: 'app-sample-content-note',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltAlert, VoltAlertDescription],
  host: { class: 'block empty:hidden' },
  template: `
    @if (sample()) {
      <volt-alert>
        <volt-alert-description>{{ t('gallery.sampleContent') }}</volt-alert-description>
      </volt-alert>
    }
  `,
})
export class SampleContentNote {
  protected readonly t = injectAppI18n().t;

  readonly entryId = input.required<string>();
  protected readonly sample = computed(() => SAMPLE_CONTENT.has(this.entryId()));
}
