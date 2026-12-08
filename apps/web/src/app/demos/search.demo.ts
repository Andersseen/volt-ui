import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltInput, VoltSearch, VoltSearchClear } from 'volt';

@Component({
  selector: 'app-search-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltInput, VoltSearch, VoltSearchClear],
  templateUrl: './search.demo.html',
})
export class SearchDemo {}
