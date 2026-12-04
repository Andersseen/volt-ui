import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentSourceViewer } from '../../components/component-source';

/* The backend-aware source viewer for the Markdown component pages (`::demo[source-input]`). */

@Component({
  selector: 'app-form-field-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer],
  template: `<app-component-source name="form-field" />`,
})
export class FormFieldSource {}

@Component({
  selector: 'app-input-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer],
  template: `<app-component-source name="input" />`,
})
export class InputSource {}

@Component({
  selector: 'app-checkbox-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer],
  template: `<app-component-source name="checkbox" />`,
})
export class CheckboxSource {}

@Component({
  selector: 'app-select-source',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ComponentSourceViewer],
  template: `<app-component-source name="select" />`,
})
export class SelectSource {}
