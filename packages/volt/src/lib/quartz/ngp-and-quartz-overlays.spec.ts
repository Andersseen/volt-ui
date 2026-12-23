import type { Type } from '@angular/core';
import { describe } from 'vitest';
import * as NgpDrawer from '../components/drawer';
import * as NgpMenu from '../components/dropdown-menu';
import * as NgpPopover from '../components/popover';
import * as NgpToast from '../components/toast';
import * as QuartzDrawer from './drawer';
import * as QuartzMenu from './dropdown-menu';
import * as QuartzPopover from './popover';
import * as QuartzToast from './toast';
import {
  describeDrawerContract,
  describePopoverContract,
  describeToastContract,
} from '../../../testing/overlays-contract';
import {
  describeMenuSchedulingContract,
  describePopoverSchedulingContract,
  NGP_SCHEDULING,
  QUARTZ_SCHEDULING,
} from '../../../testing/scheduling-contract';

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

const SCHEDULING = [
  ['ng-primitives', NgpPopover, NgpMenu, NGP_SCHEDULING],
  ['quartz', QuartzPopover, QuartzMenu, QUARTZ_SCHEDULING],
] as const;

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

  for (const [label, popover, menu, behaviour] of SCHEDULING) {
    describePopoverSchedulingContract(label, declarables(popover), behaviour);
    describeMenuSchedulingContract(label, declarables(menu), behaviour);
  }
});
