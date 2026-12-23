import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectAppI18n } from '@shared/i18n/i18n';

/**
 * Says, next to a live preview, which headless engine it runs on (VOLT-AUD-006). Every Recipes
 * preview is compiled once, with the default engine; the backend toggle in the install panel only
 * changes the command and the files it writes, so the preview itself must not look switchable.
 */
@Component({
  selector: 'app-preview-engine',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="text-xs text-muted-foreground"
    data-testid="preview-engine"
    data-engine="ng-primitives"
    >{{ t('gallery.previewEngineMarker') }}</span
  >`,
  host: { class: 'flex justify-end' },
})
export class PreviewEngine {
  protected readonly t = injectAppI18n().t;
}
