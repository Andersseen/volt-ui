import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltFormField, VoltInput, VoltLabel } from 'volt';
import { injectDemoContext } from '../../components/demo/demo-context';
import type { InputPlayground } from './input-playground';

/** What the input playground renders, compiled once per headless backend. */
@Component({
  selector: 'app-input-playground-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltFormField, VoltInput, VoltLabel],
  template: `
    <volt-form-field class="mx-auto max-w-xs">
      <volt-label>Email</volt-label>
      <volt-input
        type="email"
        [size]="playground.size()"
        [state]="playground.state()"
        [disabled]="playground.disabled()"
        [required]="playground.required()"
        [placeholder]="playground.placeholder()"
        [(value)]="playground.value"
      />
      <p class="text-sm text-muted-foreground" aria-live="polite">
        Value: <code class="text-foreground">{{ playground.value() || '—' }}</code>
      </p>
    </volt-form-field>
  `,
})
export class InputPlaygroundStage {
  protected readonly playground = injectDemoContext<InputPlayground>();
}
