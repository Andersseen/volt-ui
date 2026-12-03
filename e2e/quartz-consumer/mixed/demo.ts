import { ChangeDetectionStrategy, Component } from '@angular/core';
// Both distributions of the same components in one application, as the audit reproduced: the packed
// package and the CLI's copy of it (`./ui`, written by the packed @voltui/cli).
import {
  VoltFormField,
  VoltLabel,
  VoltHint,
  VoltError,
  VoltInput,
  VoltTextarea,
  VoltCheckbox,
  VoltSwitch,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltRadioGroup,
  VoltRadioItem,
  VoltCombobox,
  VoltSlider,
  VoltRangeSlider,
  VoltDialog,
  VoltDialogOverlay,
  VoltDialogContent,
  VoltDialogTitle,
  VoltDialogDescription,
} from '@voltui/components';
import {
  UiFormField,
  UiLabel,
  UiHint,
  UiError,
  UiInput,
  UiTextarea,
  UiCheckbox,
  UiSwitch,
  UiSelect,
  UiSelectContent,
  UiSelectItem,
  UiRadioGroup,
  UiRadioItem,
  UiCombobox,
  UiSlider,
  UiRangeSlider,
  UiDialog,
  UiDialogOverlay,
  UiDialogContent,
  UiDialogTitle,
  UiDialogDescription,
} from './ui';

@Component({
  selector: 'app-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltFormField,
    VoltLabel,
    VoltHint,
    VoltError,
    VoltInput,
    VoltTextarea,
    VoltCheckbox,
    VoltSwitch,
    VoltSelect,
    VoltSelectContent,
    VoltSelectItem,
    VoltRadioGroup,
    VoltRadioItem,
    VoltCombobox,
    VoltSlider,
    VoltRangeSlider,
    VoltDialog,
    VoltDialogOverlay,
    VoltDialogContent,
    VoltDialogTitle,
    VoltDialogDescription,
    UiFormField,
    UiLabel,
    UiHint,
    UiError,
    UiInput,
    UiTextarea,
    UiCheckbox,
    UiSwitch,
    UiSelect,
    UiSelectContent,
    UiSelectItem,
    UiRadioGroup,
    UiRadioItem,
    UiCombobox,
    UiSlider,
    UiRangeSlider,
    UiDialog,
    UiDialogOverlay,
    UiDialogContent,
    UiDialogTitle,
    UiDialogDescription,
  ],
  template: `
    <main>
      <section aria-label="Package">
        <volt-form-field>
          <volt-label>Package email</volt-label>
          <volt-input />
          <volt-hint>Package email hint</volt-hint>
          <volt-error>Package email error</volt-error>
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package notes</volt-label>
          <volt-textarea />
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package terms</volt-label>
          <volt-checkbox />
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package news</volt-label>
          <volt-switch />
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package plan</volt-label>
          <volt-select>
            <volt-select-content>
              <volt-select-item value="free">Free</volt-select-item>
            </volt-select-content>
          </volt-select>
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package size</volt-label>
          <volt-radio-group>
            <volt-radio-item value="s">Package small</volt-radio-item>
            <volt-radio-item value="l">Package large</volt-radio-item>
          </volt-radio-group>
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package fruit</volt-label>
          <volt-combobox [items]="fruit" />
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package volume</volt-label>
          <volt-slider />
        </volt-form-field>
        <volt-form-field>
          <volt-label>Package price</volt-label>
          <volt-range-slider />
        </volt-form-field>
        <label for="package-own">Package own id</label>
        <volt-checkbox id="package-own" />
        <button type="button" [voltDialog]="packageDialog">Package open dialog</button>
        <ng-template #packageDialog let-close="close">
          <div voltDialogOverlay></div>
          <div voltDialogContent>
            <h2 voltDialogTitle>Package dialog title</h2>
            <p voltDialogDescription>Package dialog description</p>
            <button type="button" (click)="close()">Package close</button>
          </div>
        </ng-template>
      </section>
      <section aria-label="Copy">
        <ui-form-field>
          <ui-label>Copy email</ui-label>
          <ui-input />
          <ui-hint>Copy email hint</ui-hint>
          <ui-error>Copy email error</ui-error>
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy notes</ui-label>
          <ui-textarea />
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy terms</ui-label>
          <ui-checkbox />
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy news</ui-label>
          <ui-switch />
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy plan</ui-label>
          <ui-select>
            <ui-select-content>
              <ui-select-item value="free">Free</ui-select-item>
            </ui-select-content>
          </ui-select>
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy size</ui-label>
          <ui-radio-group>
            <ui-radio-item value="s">Copy small</ui-radio-item>
            <ui-radio-item value="l">Copy large</ui-radio-item>
          </ui-radio-group>
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy fruit</ui-label>
          <ui-combobox [items]="fruit" />
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy volume</ui-label>
          <ui-slider />
        </ui-form-field>
        <ui-form-field>
          <ui-label>Copy price</ui-label>
          <ui-range-slider />
        </ui-form-field>
        <label for="copy-own">Copy own id</label>
        <ui-checkbox id="copy-own" />
        <button type="button" [uiDialog]="copyDialog">Copy open dialog</button>
        <ng-template #copyDialog let-close="close">
          <div uiDialogOverlay></div>
          <div uiDialogContent>
            <h2 uiDialogTitle>Copy dialog title</h2>
            <p uiDialogDescription>Copy dialog description</p>
            <button type="button" (click)="close()">Copy close</button>
          </div>
        </ng-template>
      </section>
    </main>
  `,
})
export class Demo {
  protected readonly fruit = ['Apple', 'Pear'];
}
