import {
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
} from '../../quartz-api';
import { describeFormFieldSsrContract } from '../../../testing/form-field-ssr-contract';

describeFormFieldSsrContract('quartz', [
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
