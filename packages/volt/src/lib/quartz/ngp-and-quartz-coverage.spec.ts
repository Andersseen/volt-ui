import type { Type } from '@angular/core';
import { describe } from 'vitest';
import * as NgpCombobox from '../components/combobox';
import * as NgpFormField from '../components/form-field';
import * as NgpNavigationMenu from '../components/navigation-menu';
import * as NgpProgress from '../components/progress';
import * as NgpSlider from '../components/slider';
import * as NgpTextarea from '../components/textarea';
import * as QuartzCombobox from './combobox';
import * as QuartzFormField from './form-field';
import * as QuartzNavigationMenu from './navigation-menu';
import * as QuartzProgress from './progress';
import * as QuartzSlider from './slider';
import * as QuartzTextarea from './textarea';
import {
  describeComboboxContract,
  describeNavigationMenuContract,
  describeProgressContract,
  describeSliderContract,
  describeTextareaContract,
} from '../../../testing/coverage-contract';

/** The standalone classes a barrel exports (components and directives, not functions or tokens). */
const declarables = (...barrels: object[]): Type<unknown>[] =>
  barrels.flatMap(barrel =>
    Object.values(barrel).filter(
      (value): value is Type<unknown> =>
        typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)
    )
  );

const BACKENDS = {
  'ng-primitives': {
    progress: NgpProgress,
    slider: NgpSlider,
    textarea: [NgpTextarea, NgpFormField],
    navigation: NgpNavigationMenu,
    combobox: NgpCombobox,
  },
  quartz: {
    progress: QuartzProgress,
    slider: QuartzSlider,
    textarea: [QuartzTextarea, QuartzFormField],
    navigation: QuartzNavigationMenu,
    combobox: QuartzCombobox,
  },
} as const;

for (const [label, backend] of Object.entries(BACKENDS)) {
  describe(`${label} backend`, () => {
    describeProgressContract(label, declarables(backend.progress));
    describeSliderContract(label, declarables(backend.slider));
    describeTextareaContract(label, declarables(...backend.textarea));
    describeNavigationMenuContract(label, declarables(backend.navigation));
    describeComboboxContract(label, declarables(backend.combobox));
  });
}
