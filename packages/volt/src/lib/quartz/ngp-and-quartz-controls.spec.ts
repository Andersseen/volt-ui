import type { Type } from '@angular/core';
import { describe } from 'vitest';
import * as NgpAutofill from '../components/autofill';
import * as NgpInputOtp from '../components/input-otp';
import * as NgpRangeSlider from '../components/range-slider';
import * as NgpToolbar from '../components/toolbar';
import * as QuartzAutofill from './autofill';
import * as QuartzInputOtp from './input-otp';
import * as QuartzRangeSlider from './range-slider';
import * as QuartzToolbar from './toolbar';
import {
  describeAutofillContract,
  describeInputOtpContract,
  describeRangeSliderContract,
  describeToolbarContract,
} from '../../../testing/controls-contract';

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
    toolbar: NgpToolbar,
    autofill: NgpAutofill,
    rangeSlider: NgpRangeSlider,
    inputOtp: NgpInputOtp,
    animations: { start: 'ngp-autofill-start', end: 'ngp-autofill-end' },
  },
  quartz: {
    toolbar: QuartzToolbar,
    autofill: QuartzAutofill,
    rangeSlider: QuartzRangeSlider,
    inputOtp: QuartzInputOtp,
    animations: { start: 'qz-autofill-start', end: 'qz-autofill-cancel' },
  },
} as const;

for (const [label, backend] of Object.entries(BACKENDS)) {
  describe(`${label} backend`, () => {
    describeToolbarContract(label, declarables(backend.toolbar));
    describeAutofillContract(label, declarables(backend.autofill), backend.animations);
    describeRangeSliderContract(label, declarables(backend.rangeSlider));
    describeInputOtpContract(label, declarables(backend.inputOtp));
  });
}
