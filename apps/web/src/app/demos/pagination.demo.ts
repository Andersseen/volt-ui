import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  VoltPagination,
  VoltPaginationPrevious,
  VoltPaginationButton,
  VoltPaginationNext,
} from 'volt';
import { preserved } from '../components/demo/demo-memory';

@Component({
  selector: 'app-pagination-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltPagination, VoltPaginationPrevious, VoltPaginationButton, VoltPaginationNext],
  templateUrl: './pagination.demo.html',
})
export class PaginationDemo {
  readonly page = preserved('page', 2);
}
