import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectAppI18n } from '@shared/i18n/i18n';
import { VoltCard } from 'volt';

/** The AI pages' one statement that a project may run on either headless backend. */
@Component({
  selector: 'app-ai-backends-note',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltCard],
  host: { class: 'block' },
  template: `
    <volt-card class="block p-4 space-y-2">
      <h2 class="font-semibold">{{ t('landing.backends.title') }}</h2>
      <p class="text-sm text-muted-foreground">{{ t('landing.backends.lead') }}</p>
      <ul class="space-y-1 text-sm">
        <li class="flex flex-wrap gap-x-3">
          <code>&#64;voltui/components</code> <code>ng-primitives</code>
        </li>
        <li class="flex flex-wrap gap-x-3">
          <code>&#64;voltui/components/quartz</code> <code>--base=quartz</code>
        </li>
      </ul>
    </volt-card>
  `,
})
export class AiBackendsNote {
  protected readonly t = injectAppI18n().t;
}
