import { afterNextRender, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VoltNativeSelect, VoltToggleGroup, VoltToggleGroupItem } from 'volt';
import { injectAppI18n } from '../i18n/i18n';
import { BackendStore, isBackend } from '../services/backend-choice';
import { DistributionModeStore } from '../services/distribution-mode';

/**
 * How the code reaches the visitor's project (npm package or CLI copy) and, beside it, the headless
 * backend. Every code panel, source viewer and install command follows both.
 */
@Component({
  selector: 'app-implementation-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltNativeSelect, VoltToggleGroup, VoltToggleGroupItem],
  host: {
    class: 'flex flex-wrap items-center justify-between gap-x-6 gap-y-3',
    'data-toc-ignore': '',
  },
  template: `
    <volt-toggle-group
      type="single"
      class="flex-wrap"
      [allowDeselection]="false"
      [value]="[distribution.mode()]"
      (valueChange)="onMode($event)"
      [attr.aria-label]="t('ui.codePanel.modeLabel')"
    >
      <volt-toggle-group-item value="package" size="sm">{{
        t('ui.codePanel.modePackageRecommended')
      }}</volt-toggle-group-item>
      <volt-toggle-group-item value="copy" size="sm">{{
        t('ui.codePanel.modeCopy')
      }}</volt-toggle-group-item>
    </volt-toggle-group>
    <!-- Secondary: most visitors never change the engine, and whoever did keeps their choice. -->
    <label class="flex items-center gap-2 text-xs text-muted-foreground">
      {{ t('gallery.cli.backendLabel') }}
      <select
        voltNativeSelect
        class="h-control-sm w-auto py-1 text-xs"
        [value]="backend.backend()"
        (change)="onBackend($any($event.target).value)"
      >
        <option value="ng-primitives">{{ t('gallery.cli.backendDefault') }}</option>
        <option value="quartz">{{ t('gallery.cli.backendQuartz') }}</option>
      </select>
    </label>
  `,
})
export class ImplementationPicker {
  protected readonly t = injectAppI18n().t;
  protected readonly backend = inject(BackendStore);
  protected readonly distribution = inject(DistributionModeStore);

  constructor() {
    afterNextRender(() => {
      this.backend.restore();
      this.distribution.restore();
    });
  }

  protected onBackend(next: string): void {
    if (isBackend(next)) this.backend.set(next);
  }

  protected onMode([next]: string[]): void {
    if (next === 'package' || next === 'copy') this.distribution.set(next);
  }
}
