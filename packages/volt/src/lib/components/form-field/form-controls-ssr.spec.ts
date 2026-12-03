import { VoltCheckbox } from '../checkbox';
import { VoltInput } from '../input';
import { VoltSelect, VoltSelectContent, VoltSelectItem } from '../select';
import { VoltSwitch } from '../switch';
import { VoltTextarea } from '../textarea';
import { VoltError, VoltFormField, VoltHint, VoltLabel } from './';
import { describeFormFieldSsrContract } from '../../../../testing/form-field-ssr-contract';

describeFormFieldSsrContract('ng-primitives', [
  VoltCheckbox,
  VoltError,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltSwitch,
  VoltTextarea,
]);
