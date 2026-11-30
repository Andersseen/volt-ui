import type { Type } from '@angular/core';
import { describe } from 'vitest';
import * as NgpAvatar from '../components/avatar';
import * as NgpButton from '../components/button';
import * as NgpDialog from '../components/dialog';
import * as NgpDropdownMenu from '../components/dropdown-menu';
import * as NgpFormField from '../components/form-field';
import * as NgpInput from '../components/input';
import * as NgpMeter from '../components/meter';
import * as NgpPagination from '../components/pagination';
import * as NgpSearch from '../components/search';
import * as NgpSelect from '../components/select';
import * as NgpTooltip from '../components/tooltip';
import * as NgpSidebar from '../layouts/sidebar';
import * as QuartzAvatar from './avatar';
import * as QuartzButton from './button';
import * as QuartzDialog from './dialog';
import * as QuartzDropdownMenu from './dropdown-menu';
import * as QuartzFormField from './form-field';
import * as QuartzInput from './input';
import * as QuartzMeter from './meter';
import * as QuartzPagination from './pagination';
import * as QuartzSearch from './search';
import * as QuartzSelect from './select';
import * as QuartzTooltip from './tooltip';
import * as QuartzSidebar from './sidebar';
import {
  describeAvatarContract,
  describeButtonContract,
  describeDialogContract,
  describeDropdownMenuContract,
  describeFormFieldContract,
  describeMeterContract,
  describePaginationContract,
  describeSearchContract,
  describeSidebarItemContract,
  describeTooltipContract,
} from '../../../testing/application-contract';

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
    avatar: NgpAvatar,
    button: NgpButton,
    dialog: NgpDialog,
    menu: NgpDropdownMenu,
    field: [NgpFormField, NgpInput, NgpSelect],
    meter: NgpMeter,
    pagination: NgpPagination,
    search: NgpSearch,
    tooltip: NgpTooltip,
    sidebar: NgpSidebar,
    dialogService: NgpDialog.VoltDialogService,
  },
  quartz: {
    avatar: QuartzAvatar,
    button: QuartzButton,
    dialog: QuartzDialog,
    menu: QuartzDropdownMenu,
    field: [QuartzFormField, QuartzInput, QuartzSelect],
    meter: QuartzMeter,
    pagination: QuartzPagination,
    search: QuartzSearch,
    tooltip: QuartzTooltip,
    sidebar: QuartzSidebar,
    dialogService: QuartzDialog.VoltDialogService,
  },
} as const;

describe('headless backends share one Volt contract for the application-starter families', () => {
  for (const [label, b] of Object.entries(BACKENDS)) {
    describeButtonContract(label, declarables(b.button));
    describeSearchContract(label, declarables(b.search, b.field[1]));
    describeAvatarContract(label, declarables(b.avatar));
    describeMeterContract(label, declarables(b.meter));
    describePaginationContract(label, declarables(b.pagination));
    describeFormFieldContract(label, declarables(...b.field));
    describeTooltipContract(label, declarables(b.tooltip));
    describeDropdownMenuContract(label, declarables(b.menu));
    describeDialogContract(
      label,
      declarables(b.dialog, b.button, b.search, b.field[1]),
      b.dialogService as never
    );
    describeSidebarItemContract(label, declarables(b.sidebar));
  }
});
