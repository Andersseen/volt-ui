import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltFormField, VoltLabel, VoltSelect, VoltSelectContent, VoltSelectItem } from 'volt';
import { injectDemoContext } from '../../components/demo/demo-context';
import type { SelectPlayground } from './select-playground';

/** What the select playground renders, compiled once per headless backend. */
@Component({
  selector: 'app-select-playground-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltFormField, VoltLabel, VoltSelect, VoltSelectContent, VoltSelectItem],
  template: `
    <volt-form-field class="mx-auto max-w-xs">
      <volt-label>Plan</volt-label>
      <volt-select
        [placeholder]="playground.placeholder()"
        [disabled]="playground.disabled()"
        [required]="playground.required()"
        [(value)]="playground.value"
      >
        <volt-select-content>
          <volt-select-item value="free">Free</volt-select-item>
          <volt-select-item value="team" disabled>Team</volt-select-item>
          <volt-select-item value="pro">Pro</volt-select-item>
          <volt-select-item value="enterprise">Enterprise</volt-select-item>
        </volt-select-content>
      </volt-select>
      <p class="text-sm text-muted-foreground" aria-live="polite">
        Value: <code class="text-foreground">{{ playground.value() ?? '—' }}</code>
      </p>
    </volt-form-field>
  `,
})
export class SelectPlaygroundStage {
  protected readonly playground = injectDemoContext<SelectPlayground>();
}
