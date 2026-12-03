import { VoltCheckbox as NgpCheckbox } from '../components/checkbox';
import {
  VoltError as NgpError,
  VoltFormField as NgpFormField,
  VoltHint as NgpHint,
  VoltLabel as NgpLabel,
} from '../components/form-field';
import {
  VoltSelect as NgpSelect,
  VoltSelectContent as NgpSelectContent,
  VoltSelectItem as NgpSelectItem,
} from '../components/select';
import { VoltSwitch as NgpSwitch } from '../components/switch';
import { VoltCheckbox as QuartzCheckbox } from './checkbox';
import { VoltError, VoltFormField, VoltHint, VoltLabel } from './form-field';
import { VoltSelect, VoltSelectContent, VoltSelectItem } from './select';
import { VoltSwitch as QuartzSwitch } from './switch';
import { describeFormFieldControlsContract } from '../../../testing/form-field-controls-contract';

describeFormFieldControlsContract('ng-primitives', {
  field: NgpFormField,
  label: NgpLabel,
  hint: NgpHint,
  error: NgpError,
  checkbox: NgpCheckbox,
  switch: NgpSwitch,
  select: NgpSelect,
  selectContent: NgpSelectContent,
  selectItem: NgpSelectItem,
});

describeFormFieldControlsContract('quartz', {
  field: VoltFormField,
  label: VoltLabel,
  hint: VoltHint,
  error: VoltError,
  checkbox: QuartzCheckbox,
  switch: QuartzSwitch,
  select: VoltSelect,
  selectContent: VoltSelectContent,
  selectItem: VoltSelectItem,
});
