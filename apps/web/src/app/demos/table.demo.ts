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

@Component({
  selector: 'app-table-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
