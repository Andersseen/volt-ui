import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VoltCard, VoltCardContent, VoltCardHeader } from 'volt';
import { ScrollRegion } from '@shared/components/scroll-region';
import { injectAppI18n } from '@shared/i18n/i18n';

/**
 * A code or terminal sample on a Volt card: an optional file name in the header, monospace body.
 *
 * The body is projected, so callers decide whether it is a `<pre>`, a list of files or a
 * terminal transcript.
 */
@Component({
  selector: 'app-code-window',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltCard, VoltCardContent, VoltCardHeader, ScrollRegion],
  host: { class: 'block min-w-0' },
  template: `
    <volt-card class="overflow-hidden shadow-xl shadow-black/5">
      @if (file()) {
        <volt-card-header
          class="flex-row items-center justify-between border-b border-border px-4 py-2.5"
        >
          <span class="truncate font-mono text-xs text-muted-foreground">{{ file() }}</span>
        </volt-card-header>
      }
      <!-- The element that scrolls is the one that takes focus, and only while it scrolls. -->
      <volt-card-content
        class="overflow-x-auto p-5 font-mono text-xs leading-6 sm:text-sm"
        [appScrollRegion]="regionLabel()"
      >
        <ng-content />
      </volt-card-content>
    </volt-card>
  `,
})
export class CodeWindow {
  /** The file the sample stands for, shown in the header. Omit for a bare panel. */
  readonly file = input<string>();

  private readonly t = injectAppI18n().t;
  protected readonly regionLabel = computed(() => {
    const name = this.file();
    return name ? this.t('ui.codeWindow.named', { name }) : this.t('ui.codeWindow.unnamed');
  });
}
