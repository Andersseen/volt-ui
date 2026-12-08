import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { VoltBadge, VoltCard, VoltCardContent, VoltCardHeader, VoltCardTitle } from 'volt';
import { Prose } from '@shared/components/prose';

/** One option of a choice (a backend, a distribution): its name, an optional badge and what it means. */
@Component({
  selector: 'app-choice-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Prose, VoltBadge, VoltCard, VoltCardContent, VoltCardHeader, VoltCardTitle],
  host: { class: 'block', '[attr.data-selected]': 'selected() ? "" : null' },
  template: `
    <volt-card
      class="h-full transition-colors"
      [class]="selected() ? 'border-primary shadow-lg shadow-primary/10' : ''"
    >
      <volt-card-header class="flex-row flex-wrap items-center gap-2 space-y-0 pb-2">
        <volt-card-title class="text-lg">{{ name() }}</volt-card-title>
        @if (badge()) {
          <volt-badge variant="outline">{{ badge() }}</volt-badge>
        }
      </volt-card-header>
      <volt-card-content>
        <app-prose class="block text-sm leading-6 text-muted-foreground" [text]="body()" />
      </volt-card-content>
    </volt-card>
  `,
})
export class ChoiceCard {
  readonly name = input.required<string>();
  readonly body = input.required<string>();
  readonly badge = input<string>('');
  /** The option the visitor has picked: marked, so the cards and the picker agree. */
  readonly selected = input<boolean, unknown>(false, { transform: booleanAttribute });
}
