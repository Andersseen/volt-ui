import type { Type } from '@angular/core';
import * as NgpCheckbox from '../components/checkbox';
import * as NgpCombobox from '../components/combobox';
import * as NgpFormField from '../components/form-field';
import * as NgpInput from '../components/input';
import * as NgpInputOtp from '../components/input-otp';
import * as NgpListbox from '../components/listbox';
import * as NgpRadio from '../components/radio';
import * as NgpRangeSlider from '../components/range-slider';
import * as NgpSelect from '../components/select';
import * as NgpSlider from '../components/slider';
import * as NgpSwitch from '../components/switch';
import * as NgpTextarea from '../components/textarea';
import * as NgpToggle from '../components/toggle';
import * as NgpToggleGroup from '../components/toggle-group';
import * as QuartzCheckbox from './checkbox';
import * as QuartzCombobox from './combobox';
import * as QuartzFormField from './form-field';
import * as QuartzInput from './input';
import * as QuartzInputOtp from './input-otp';
import * as QuartzListbox from './listbox';
import * as QuartzRadio from './radio';
import * as QuartzRangeSlider from './range-slider';
import * as QuartzSelect from './select';
import * as QuartzSlider from './slider';
import * as QuartzSwitch from './switch';
import * as QuartzTextarea from './textarea';
import * as QuartzToggle from './toggle';
import * as QuartzToggleGroup from './toggle-group';
import { describeDynamicControlContract } from '../../../testing/dynamic-control-contract';

/** The Volt components and directives a barrel exports. */
const declarables = (...barrels: object[]): Type<unknown>[] =>
  barrels.flatMap(barrel =>
    Object.entries(barrel)
      .filter(
        ([name, value]) =>
          name.startsWith('Volt') &&
          typeof value === 'function' &&
          ('ɵcmp' in value || 'ɵdir' in value)
      )
      .map(([, value]) => value as Type<unknown>)
  );

describeDynamicControlContract('ng-primitives', {
  field: NgpFormField.VoltFormField,
  label: NgpFormField.VoltLabel,
  error: NgpFormField.VoltError,
  engineKeepsFirstControl: ['native select', 'radio group', 'slider', 'range slider'],
  controls: declarables(
    NgpCheckbox,
    NgpCombobox,
    NgpInput,
    NgpInputOtp,
    NgpListbox,
    NgpRadio,
    NgpRangeSlider,
    NgpSelect,
    NgpSlider,
    NgpSwitch,
    NgpTextarea,
    NgpToggle,
    NgpToggleGroup
  ),
});

describeDynamicControlContract('quartz', {
  field: QuartzFormField.VoltFormField,
  label: QuartzFormField.VoltLabel,
  error: QuartzFormField.VoltError,
  controls: declarables(
    QuartzCheckbox,
    QuartzCombobox,
    QuartzInput,
    QuartzInputOtp,
    QuartzListbox,
    QuartzRadio,
    QuartzRangeSlider,
    QuartzSelect,
    QuartzSlider,
    QuartzSwitch,
    QuartzTextarea,
    QuartzToggle,
    QuartzToggleGroup
  ),
});
