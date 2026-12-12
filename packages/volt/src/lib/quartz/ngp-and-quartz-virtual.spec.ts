import { describe } from 'vitest';
import { VoltCombobox as NgpCombobox } from '../components/combobox';
import {
  VoltSelect as NgpSelect,
  VoltSelectContent as NgpSelectContent,
  VoltSelectItem as NgpSelectItem,
} from '../components/select';
import { VoltCombobox as QuartzCombobox } from './combobox';
import {
  VoltSelect as QuartzSelect,
  VoltSelectContent as QuartzSelectContent,
  VoltSelectItem as QuartzSelectItem,
} from './select';
import { describeVirtualSelectionContract } from '../../../testing/virtual-selection-contract';

describe('headless backends share one virtualized selection contract', () => {
  describeVirtualSelectionContract('ng-primitives', {
    select: NgpSelect,
    content: NgpSelectContent,
    item: NgpSelectItem,
    combobox: NgpCombobox,
  });
  describeVirtualSelectionContract('quartz', {
    select: QuartzSelect,
    content: QuartzSelectContent,
    item: QuartzSelectItem,
    combobox: QuartzCombobox,
  });
});
