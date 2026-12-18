import { describe } from 'vitest';
import { VoltCombobox as NgpCombobox } from '../components/combobox';
import { VoltCombobox as QuartzCombobox } from './combobox';
import { describeComboboxContract } from '../../../testing/combobox-contract';

describe('headless backends share one Volt Combobox contract', () => {
  describeComboboxContract('ng-primitives', { combobox: NgpCombobox });
  describeComboboxContract('quartz', { combobox: QuartzCombobox });
});
