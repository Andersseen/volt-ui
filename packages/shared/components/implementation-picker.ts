import { afterNextRender, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VoltToggleGroup, VoltToggleGroupItem } from 'volt';
import { injectAppI18n } from '../i18n/i18n';
import { BackendStore, isBackend } from '../services/backend-choice';
import { DistributionModeStore } from '../services/distribution-mode';

/**
 * The two independent choices of a Volt UI consumer: the headless backend and how the code arrives.
 * Every code panel, source viewer and install command follows them.
 */
@Component({
  selector: 'app-implementation-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltToggleGroup, VoltToggleGroupItem],
  host: { class: 'flex flex-wrap items-center gap-3', 'data-toc-ignore': '' },
  template: `
    <volt-toggle-group
      type="single"
      class="flex-wrap"
      [allowDeselection]="false"
      [value]="[backend.backend()]"
      (valueChange)="onBackend($event)"
      [attr.aria-label]="t('gallery.cli.backendLabel')"
    >
      <volt-toggle-group-item value="ng-primitives" size="sm">{{
        t('gallery.cli.backendDefault')
      }}</volt-toggle-group-item>
      <volt-toggle-group-item value="quartz" size="sm">{{
        t('gallery.cli.backendQuartz')
      }}</volt-toggle-group-item>
    </volt-toggle-group>
    <volt-toggle-group
      type="single"
      class="flex-wrap"
      [allowDeselection]="false"
      [value]="[distribution.mode()]"
      (valueChange)="onMode($event)"
      [attr.aria-label]="t('ui.codePanel.modeLabel')"
    >
      <volt-toggle-group-item value="package" size="sm">{{
        t('ui.codePanel.modePackage')
      }}</volt-toggle-group-item>
      <volt-toggle-group-item value="copy" size="sm">{{
        t('ui.codePanel.modeCopy')
      }}</volt-toggle-group-item>
    </volt-toggle-group>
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

  protected onBackend([next]: string[]): void {
    if (isBackend(next)) this.backend.set(next);
  }

  protected onMode([next]: string[]): void {
    if (next === 'package' || next === 'copy') this.distribution.set(next);
  }
}
