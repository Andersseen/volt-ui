import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { VoltError, VoltFormField, VoltHint, VoltInput, VoltLabel } from 'volt';
import { injectDemoContext } from '../../components/demo/demo-context';
import type { FormFieldPlayground } from './form-field-playground';

/** What the form field playground renders, compiled once per headless backend. */
@Component({
  selector: 'app-form-field-playground-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, VoltFormField, VoltLabel, VoltHint, VoltError, VoltInput],
  template: `
    <volt-form-field class="mx-auto max-w-xs">
      <volt-label>{{ playground.label() }}</volt-label>
      <volt-input
        [formControl]="playground.control"
        type="email"
        autocomplete="email"
        [required]="playground.required()"
      />
      @if (playground.hint()) {
        <volt-hint>{{ playground.hint() }}</volt-hint>
      }
      @if (playground.touched() && playground.status() === 'INVALID') {
        <volt-error>{{ playground.error() }}</volt-error>
      }
      <p class="text-sm text-muted-foreground">
        status: <code class="text-foreground">{{ playground.status() }}</code> · touched:
        <code class="text-foreground">{{ playground.touched() }}</code>
      </p>
    </volt-form-field>
  `,
})
export class FormFieldPlaygroundStage {
  protected readonly playground = injectDemoContext<FormFieldPlayground>();
}
