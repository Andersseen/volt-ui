import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltCheckbox, VoltLabel } from 'volt';
import { injectDemoContext } from '../../components/demo/demo-context';
import type { CheckboxPlayground } from './checkbox-playground';

/** What the checkbox playground renders, compiled once per headless backend. */
@Component({
  selector: 'app-checkbox-playground-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltCheckbox, VoltLabel],
  template: `
    <div class="mx-auto flex max-w-xs flex-col items-start gap-3">
      <div class="flex items-center gap-3">
        <volt-checkbox
          id="playground-checkbox"
          [checked]="playground.isChecked()"
          [indeterminate]="playground.isIndeterminate()"
          [disabled]="playground.disabled()"
          (checkedChange)="playground.onChecked($event)"
          (indeterminateChange)="playground.onIndeterminate($event)"
        />
        <volt-label htmlFor="playground-checkbox">Email me about releases</volt-label>
      </div>
      <p class="text-sm text-muted-foreground" aria-live="polite">
        aria-checked: <code class="text-foreground">{{ playground.ariaChecked() }}</code>
      </p>
    </div>
  `,
})
export class CheckboxPlaygroundStage {
  protected readonly playground = injectDemoContext<CheckboxPlayground>();
}
