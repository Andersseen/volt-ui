import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  VoltCombobox,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltToggleGroup,
  VoltToggleGroupItem,
  VoltVirtualOptions,
} from 'volt';
import { preserved } from '../components/demo/demo-memory';

interface Customer {
  id: number;
  name: string;
}

@Component({
  selector: 'app-virtual-lists-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltCombobox,
    VoltSelect,
    VoltSelectContent,
    VoltSelectItem,
    VoltToggleGroup,
    VoltToggleGroupItem,
    VoltVirtualOptions,
  ],
  templateUrl: './virtual-lists.demo.html',
})
export class VirtualListsDemo {
  readonly size = preserved('size', ['1000']);
  readonly fromSelect = signal<Customer | undefined>(undefined);
  readonly fromCombobox = signal<unknown>(undefined);

  readonly customers = computed(() =>
    Array.from({ length: Number(this.size()[0] ?? 1000) }, (_, id) => ({
      id,
      name: `Customer ${id + 1}`,
    }))
  );
  readonly name = (customer: unknown) => (customer as Customer | null)?.name ?? '';
}
