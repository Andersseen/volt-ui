import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  VoltPagination,
  VoltPaginationPrevious,
  VoltPaginationButton,
  VoltPaginationNext,
} from 'volt';

@Component({
  selector: 'app-pagination-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltPagination, VoltPaginationPrevious, VoltPaginationButton, VoltPaginationNext],
  templateUrl: './pagination.demo.html',
})
export class PaginationDemo {
  readonly page = signal(2);
}
