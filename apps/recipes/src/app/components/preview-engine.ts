import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectAppI18n } from '@shared/i18n/i18n';
import { VoltBadge } from 'volt';

/**
 * Says, next to a live preview, which headless engine it runs on (VOLT-AUD-006). Every Recipes
 * preview is compiled once, with the default engine; the backend toggle in the install panel only
 * changes the command and the files it writes, so the preview itself must not look switchable.
 */
@Component({
  selector: 'app-preview-engine',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltBadge],
  template: `<volt-badge
    variant="outline"
    data-testid="preview-engine"
    data-engine="ng-primitives"
    >{{ t('gallery.previewEngineMarker') }}</volt-badge
  >`,
  host: { class: 'flex justify-end' },
})
export class PreviewEngine {
  protected readonly t = injectAppI18n().t;
}
