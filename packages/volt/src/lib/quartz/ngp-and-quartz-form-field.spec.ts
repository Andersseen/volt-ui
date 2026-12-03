import { VoltCombobox as NgpCombobox } from '../components/combobox';
import {
  VoltRadioGroup as NgpRadioGroup,
  VoltRadioItem as NgpRadioItem,
} from '../components/radio';
import { VoltRangeSlider as NgpRangeSlider } from '../components/range-slider';
import { VoltSlider as NgpSlider } from '../components/slider';
import { VoltCombobox as QuartzCombobox } from './combobox';
import { VoltRadioGroup as QuartzRadioGroup, VoltRadioItem as QuartzRadioItem } from './radio';
import { VoltRangeSlider as QuartzRangeSlider } from './range-slider';
import { VoltSlider as QuartzSlider } from './slider';
import { describeFormFieldCompositeContract } from '../../../testing/form-field-composite-contract';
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

describeFormFieldCompositeContract('ng-primitives', {
  field: NgpFormField,
  label: NgpLabel,
  hint: NgpHint,
  error: NgpError,
  radioGroup: NgpRadioGroup,
  radioItem: NgpRadioItem,
  slider: NgpSlider,
  rangeSlider: NgpRangeSlider,
  combobox: NgpCombobox,
});

describeFormFieldCompositeContract('quartz', {
  field: VoltFormField,
  label: VoltLabel,
  hint: VoltHint,
  error: VoltError,
  radioGroup: QuartzRadioGroup,
  radioItem: QuartzRadioItem,
  slider: QuartzSlider,
  rangeSlider: QuartzRangeSlider,
  combobox: QuartzCombobox,
});
