import type { Type } from '@angular/core';
import { describe } from 'vitest';
import * as NgpDrawer from '../components/drawer';
import * as NgpPopover from '../components/popover';
import * as NgpToast from '../components/toast';
import * as QuartzDrawer from './drawer';
import * as QuartzPopover from './popover';
import * as QuartzToast from './toast';
import {
  describeDrawerContract,
  describePopoverContract,
  describeToastContract,
} from '../../../testing/overlays-contract';

const declarables = (...barrels: object[]): Type<unknown>[] =>
  barrels.flatMap(barrel =>
    Object.values(barrel).filter(
      (value): value is Type<unknown> =>
        typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)
    )
  );

const BACKENDS = {
  'ng-primitives': { drawer: NgpDrawer, popover: NgpPopover, toast: NgpToast },
  quartz: { drawer: QuartzDrawer, popover: QuartzPopover, toast: QuartzToast },
} as const;

describe('headless backends share one Volt contract for the overlay families', () => {
  for (const [label, b] of Object.entries(BACKENDS)) {
    describeDrawerContract(label, declarables(b.drawer));
    describePopoverContract(label, declarables(b.popover));
    describeToastContract(
      label,
      declarables(b.toast),
      b.toast.VoltToastService as never,
      c => b.toast.provideVoltToast(c as never) as unknown[]
    );
  }
});
