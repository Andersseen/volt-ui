import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltTable,
  VoltTableHeader,
  VoltTableBody,
  VoltTableRow,
  VoltTableHead,
  VoltTableCell,
  VoltTableCaption,
} from 'volt';
import { ScrollRegion } from '@shared/components/scroll-region';

@Component({
  selector: 'app-table-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ScrollRegion,
    VoltTable,
    VoltTableHeader,
    VoltTableBody,
    VoltTableRow,
    VoltTableHead,
    VoltTableCell,
    VoltTableCaption,
  ],
  templateUrl: './table.demo.html',
})
export class TableDemo {}
