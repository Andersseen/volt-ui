import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BackendDemo } from '../../components/demo/backend-demo';
import { CheckboxExample } from '../examples/checkbox-example';
import { FormFieldExample } from '../examples/form-field-example';
import { InputExample } from '../examples/input-example';
import { NativeSelectExample } from '../examples/native-select-example';
import { SelectExample } from '../examples/select-example';

/*
 * The live specimens of the Markdown component pages (`::demo[checkbox-example]`), each mounted
 * through `app-backend-demo` so it runs on the headless backend the visitor picked. The specimen
 * files in `examples/` stay what `::source` shows; their Quartz twins are generated from them
 * (`pnpm generate:quartz-demos`). A Doqs demo is created without inputs, which is why each
 * specimen has its own tiny host.
 */

@Component({
  selector: 'app-checkbox-example-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `<app-backend-demo name="checkbox-example" [host]="host" />`,
})
export class CheckboxExampleHost {
  protected readonly host = CheckboxExample;
}

@Component({
  selector: 'app-form-field-example-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `<app-backend-demo name="form-field-example" [host]="host" />`,
})
export class FormFieldExampleHost {
  protected readonly host = FormFieldExample;
}

@Component({
  selector: 'app-input-example-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `<app-backend-demo name="input-example" [host]="host" />`,
})
export class InputExampleHost {
  protected readonly host = InputExample;
}

@Component({
  selector: 'app-native-select-example-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `<app-backend-demo name="native-select-example" [host]="host" />`,
})
export class NativeSelectExampleHost {
  protected readonly host = NativeSelectExample;
}

@Component({
  selector: 'app-select-example-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackendDemo],
  template: `<app-backend-demo name="select-example" [host]="host" />`,
})
export class SelectExampleHost {
  protected readonly host = SelectExample;
}
