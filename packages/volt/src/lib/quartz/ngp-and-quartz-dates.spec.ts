import type { Type } from '@angular/core';
import { describe } from 'vitest';
import { NgpDatePickerCellRender, NgpDatePickerRowRender } from 'ng-primitives/date-picker';
import * as NgpDatePicker from '../components/date-picker';
import * as NgpFileUpload from '../components/file-upload';
import * as QuartzDatePicker from './date-picker';
import * as QuartzFileUpload from './file-upload';
import {
  describeDatePickerContract,
  describeDateRangePickerContract,
  describeFileUploadContract,
} from '../../../testing/dates-contract';

const declarables = (...barrels: object[]): Type<unknown>[] =>
  barrels.flatMap(barrel =>
    Object.values(barrel).filter(
      (value): value is Type<unknown> =>
        typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)
    )
  );

describe('headless backends share one Volt contract for dates and file upload', () => {
  const ngpDates = [...declarables(NgpDatePicker), NgpDatePickerRowRender, NgpDatePickerCellRender];
  const ngpRender = { row: 'ngpDatePickerRowRender', cell: 'ngpDatePickerCellRender' };
  describeDatePickerContract('ng-primitives', ngpDates, ngpRender);
  describeDateRangePickerContract('ng-primitives', ngpDates, ngpRender);
  describeFileUploadContract('ng-primitives', declarables(NgpFileUpload));

  const quartzDates = declarables(QuartzDatePicker);
  const quartzRender = { row: 'voltDatePickerRowRender', cell: 'voltDatePickerCellRender' };
  describeDatePickerContract('quartz', quartzDates, quartzRender);
  describeDateRangePickerContract('quartz', quartzDates, quartzRender);
  describeFileUploadContract('quartz', declarables(QuartzFileUpload));
});
