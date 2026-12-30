import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
// The integrated application of Plan 24 (workstream E): one admin screen built four times by
// `scripts/check-quartz-consumer.mjs` (packed package and CLI copy, each engine). Everything is
// local and deterministic: the "server" is a timer, and the first save of a session fails.
import {
  VoltAlert,
  VoltBadge,
  VoltCard,
  VoltNativeButton,
  VoltCombobox,
  VoltDialogContent,
  VoltDialogDescription,
  VoltDialogOverlay,
  VoltDialogRoot,
  VoltDialogTitle,
  VoltDrawer,
  VoltDrawerClose,
  VoltDrawerContent,
  VoltDrawerDescription,
  VoltDrawerOverlay,
  VoltDrawerTitle,
  VoltDropdownMenu,
  VoltDropdownMenuItem,
  VoltDropdownMenuTrigger,
  VoltError,
  VoltFormField,
  VoltHint,
  VoltInput,
  VoltLabel,
  VoltSelect,
  VoltSelectContent,
  VoltSelectItem,
  VoltSwitch,
  VoltTable,
  VoltTableBody,
  VoltTableCell,
  VoltTableHead,
  VoltTableHeader,
  VoltTableRow,
  VoltTabs,
  VoltTabsContent,
  VoltTabsList,
  VoltTabsTrigger,
  VoltToastService,
  VoltTooltip,
  VoltTooltipContent,
  VoltVirtualOptions,
} from './backend';

interface Customer {
  readonly id: number;
  readonly name: string;
  readonly email: string;
  readonly owner: string;
  readonly city: string | null;
  readonly active: boolean;
  readonly backup: string | null;
}

const OWNERS = Array.from({ length: 10_000 }, (_, i) => `Owner ${String(i + 1).padStart(5, '0')}`);
const CITIES = ['Amsterdam', 'Berlin', 'Kyiv', 'Lisbon', 'Madrid', 'Oslo', 'Paris', 'Vienna'];
const CUSTOMERS: readonly Customer[] = [
  'Acme Analytics',
  'Borealis Freight',
  'Cobalt Studio',
  'Delta Orchards',
  'Ember Health',
  'Fathom Labs',
  'Granite Works',
  'Harbor Legal',
].map((name, i) => ({
  id: i + 1,
  name,
  email: `billing@${name.split(' ')[0].toLowerCase()}.example`,
  owner: OWNERS[i * 7],
  city: CITIES[i],
  active: i % 3 !== 2,
  backup: null,
}));

const COPY = {
  en: {
    title: 'Customers',
    search: 'Search customers',
    status: 'Status',
    all: 'All',
    active: 'Active',
    paused: 'Paused',
    name: 'Name',
    owner: 'Account owner',
    actions: 'Actions for',
    edit: 'Edit',
    remove: 'Delete',
    empty: 'No customers match these filters.',
  },
  long: {
    title: 'Customers and subscription accounts',
    search: 'Search customers by their registered company name',
    status: 'Current subscription status of the account',
    all: 'Every status, including archived ones',
    active: 'Active and billed automatically',
    paused: 'Paused until further notice',
    name: 'Registered legal name of the company',
    owner: 'Person responsible for the account relationship',
    actions: 'Actions for',
    edit: 'Edit details',
    remove: 'Delete permanently',
    empty:
      'No customers match the filters that are currently applied. Clear the search to see all.',
  },
} as const;

const SAVE_DELAY = 200;
const SEARCH_DELAY = 150;

@Component({
  selector: 'app-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    VoltAlert,
    VoltBadge,
    VoltCard,
    VoltNativeButton,
    VoltCombobox,
    VoltDialogContent,
    VoltDialogDescription,
    VoltDialogOverlay,
    VoltDialogRoot,
    VoltDialogTitle,
    VoltDrawer,
    VoltDrawerClose,
    VoltDrawerContent,
    VoltDrawerDescription,
    VoltDrawerOverlay,
    VoltDrawerTitle,
    VoltDropdownMenu,
    VoltDropdownMenuItem,
    VoltDropdownMenuTrigger,
    VoltError,
    VoltFormField,
    VoltHint,
    VoltInput,
    VoltLabel,
    VoltSelect,
    VoltSelectContent,
    VoltSelectItem,
    VoltSwitch,
    VoltTable,
    VoltTableBody,
    VoltTableCell,
    VoltTableHead,
    VoltTableHeader,
    VoltTableRow,
    VoltTabs,
    VoltTabsContent,
    VoltTabsList,
    VoltTabsTrigger,
    VoltTooltip,
    VoltTooltipContent,
    VoltVirtualOptions,
  ],
  template: `
    <main class="mx-auto flex max-w-4xl flex-col gap-4 p-4">
      <header class="flex flex-wrap items-center justify-between gap-2">
        <h1 #heading tabindex="-1" class="text-xl font-semibold">{{ t().title }}</h1>
        <!-- The static classes are the point: hydration must not strip the styles beside them. -->
        <volt-card class="flex flex-wrap gap-2 p-2">
          <button
            voltButton
            class="shrink-0"
            type="button"
            variant="outline"
            size="sm"
            (click)="toggleDark()"
          >
            Dark mode
          </button>
          <button voltButton type="button" variant="outline" size="sm" (click)="nextColor()">
            Next palette
          </button>
          <button voltButton type="button" variant="outline" size="sm" (click)="toggleLabels()">
            Long labels
          </button>
          <button voltButton type="button" variant="outline" size="sm" (click)="toggleDirection()">
            Text direction
          </button>
        </volt-card>
      </header>

      <volt-tabs value="customers">
        <volt-tabs-list aria-label="Sections">
          <volt-tabs-trigger value="customers">Directory</volt-tabs-trigger>
          <volt-tabs-trigger value="activity">Activity</volt-tabs-trigger>
        </volt-tabs-list>

        <volt-tabs-content value="customers">
          <div class="flex flex-col gap-3 pt-3">
            <div class="grid gap-3 sm:grid-cols-2">
              <volt-form-field>
                <volt-label>{{ t().search }}</volt-label>
                <volt-input type="search" [formControl]="query" />
              </volt-form-field>
              <volt-form-field>
                <volt-label>{{ t().status }}</volt-label>
                <volt-select [formControl]="status" [displayWith]="statusLabel()">
                  <volt-select-content>
                    <volt-select-item value="all">{{ t().all }}</volt-select-item>
                    <volt-select-item value="active">{{ t().active }}</volt-select-item>
                    <volt-select-item value="paused">{{ t().paused }}</volt-select-item>
                  </volt-select-content>
                </volt-select>
              </volt-form-field>
            </div>

            <p role="status" class="text-sm text-muted-foreground">{{ visible().length }} shown</p>

            @if (visible().length === 0) {
              <p data-testid="empty">{{ t().empty }}</p>
            } @else {
              <div
                class="relative overflow-x-auto"
                tabindex="0"
                role="region"
                [attr.aria-label]="t().title"
              >
                <volt-table>
                  <volt-table-header>
                    <volt-table-row>
                      <volt-table-head>{{ t().name }}</volt-table-head>
                      <volt-table-head>{{ t().owner }}</volt-table-head>
                      <volt-table-head>{{ t().status }}</volt-table-head>
                      <volt-table-head><span class="sr-only">Actions</span></volt-table-head>
                    </volt-table-row>
                  </volt-table-header>
                  <volt-table-body>
                    @for (row of visible(); track row.id) {
                      <volt-table-row [attr.data-testid]="'row-' + row.id">
                        <volt-table-cell>{{ row.name }}</volt-table-cell>
                        <volt-table-cell>{{ row.owner }}</volt-table-cell>
                        <volt-table-cell>
                          <volt-badge variant="secondary">{{
                            row.active ? t().active : t().paused
                          }}</volt-badge>
                        </volt-table-cell>
                        <volt-table-cell>
                          <div class="flex justify-end gap-2">
                            <button
                              voltButton
                              type="button"
                              size="sm"
                              variant="outline"
                              [attr.aria-label]="t().edit + ' ' + row.name"
                              [voltDrawer]="editPanel"
                              (click)="startEdit(row)"
                            >
                              {{ t().edit }}
                            </button>
                            <button
                              voltButton
                              type="button"
                              size="sm"
                              variant="ghost"
                              [attr.aria-label]="t().actions + ' ' + row.name"
                              [voltTooltip]="moreTip"
                              [voltDropdownMenu]="rowMenu"
                              (click)="target.set(row)"
                            >
                              ⋯
                            </button>
                          </div>
                        </volt-table-cell>
                      </volt-table-row>
                    }
                  </volt-table-body>
                </volt-table>
              </div>
            }
          </div>
        </volt-tabs-content>
        <volt-tabs-content value="activity">
          <p class="pt-3" data-testid="activity">{{ activity() }}</p>
        </volt-tabs-content>
      </volt-tabs>
    </main>

    <ng-template #moreTip><volt-tooltip-content>More actions</volt-tooltip-content></ng-template>

    <ng-template #rowMenu>
      <volt-dropdown-menu>
        <volt-dropdown-menu-item (click)="duplicate()">Duplicate</volt-dropdown-menu-item>
        <volt-dropdown-menu-item (click)="confirming.set(true)">{{
          t().remove
        }}</volt-dropdown-menu-item>
      </volt-dropdown-menu>
    </ng-template>

    <ng-template #editPanel let-close="close">
      <div voltDrawerOverlay></div>
      <div voltDrawerContent side="right">
        <h2 voltDrawerTitle>Edit customer</h2>
        <p voltDrawerDescription>Changes are saved to the directory.</p>
        <volt-drawer-close />
        <form
          class="grid grid-cols-[minmax(0,1fr)] gap-4 py-4"
          [formGroup]="form"
          (submit)="$event.preventDefault(); save(close)"
        >
          @if (failure()) {
            <volt-alert variant="destructive" role="alert">
              <p>{{ failure() }}</p>
              <button voltButton type="submit" size="sm" variant="outline">Retry</button>
            </volt-alert>
          }
          <volt-form-field>
            <volt-label>{{ t().name }}</volt-label>
            <volt-input formControlName="name" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <volt-error>Enter the company name.</volt-error>
            }
          </volt-form-field>
          <volt-form-field>
            <volt-label>Billing email</volt-label>
            <volt-input type="email" formControlName="email" />
            <volt-hint>Invoices are sent here.</volt-hint>
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <volt-error>Enter a valid email address.</volt-error>
            }
          </volt-form-field>
          <volt-form-field>
            <volt-label>{{ t().owner }}</volt-label>
            <volt-select formControlName="owner" [displayWith]="text">
              <volt-select-content>
                <volt-virtual-options [items]="owners" [itemLabel]="text" [itemSize]="32">
                  <ng-template let-owner let-index="index">
                    <volt-select-item [value]="owner" [index]="index">{{ owner }}</volt-select-item>
                  </ng-template>
                </volt-virtual-options>
              </volt-select-content>
            </volt-select>
          </volt-form-field>
          <volt-combobox
            formControlName="city"
            label="City"
            toggleLabel="Show cities"
            placeholder="Type to search cities"
            filterMode="manual"
            [items]="cities()"
            [itemLabel]="text"
            [loading]="searching()"
            (queryChange)="searchCities($event)"
          />
          <volt-combobox
            formControlName="backup"
            label="Backup owner"
            toggleLabel="Show backup owners"
            placeholder="Type to search 10,000 people"
            virtual
            [itemSize]="32"
            [items]="owners"
            [itemLabel]="text"
          />
          <label class="flex items-center gap-2 text-sm">
            <volt-switch formControlName="active" aria-label="Billed automatically" />
            Billed automatically
          </label>
          <div class="flex flex-wrap justify-end gap-2">
            <button voltButton type="button" variant="outline" (click)="close()">Cancel</button>
            <button voltButton type="submit">{{ saving() ? 'Saving…' : 'Save changes' }}</button>
          </div>
        </form>
      </div>
    </ng-template>

    <ng-template
      voltDialogRoot
      role="alertdialog"
      initialFocus="[data-cancel]"
      [(open)]="confirming"
      (closed)="afterConfirm($event)"
      let-close="close"
    >
      <div voltDialogOverlay></div>
      <div voltDialogContent>
        <h2 voltDialogTitle>Delete {{ target()?.name }}?</h2>
        <p voltDialogDescription>This removes the customer from the directory.</p>
        <div class="flex justify-end gap-2">
          <button voltButton data-cancel type="button" variant="outline" (click)="close()">
            Keep
          </button>
          <button voltButton type="button" variant="destructive" (click)="close('delete')">
            Confirm deletion
          </button>
        </div>
      </div>
    </ng-template>
  `,
})
export class Demo {
  private readonly document = inject(DOCUMENT);
  private readonly toast = inject(VoltToastService);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly owners = OWNERS;
  protected readonly text = (value: unknown): string => (value == null ? '' : String(value));

  private readonly locale = signal<keyof typeof COPY>('en');
  protected readonly t = computed(() => COPY[this.locale()]);
  protected readonly statusLabel = computed(() => {
    const copy = this.t();
    return (value: unknown): string => copy[value as 'all' | 'active' | 'paused'] ?? '';
  });

  private readonly customers = signal<readonly Customer[]>(CUSTOMERS);
  protected readonly query = new FormControl('', { nonNullable: true });
  protected readonly status = new FormControl('all', { nonNullable: true });
  private readonly search = toSignal(this.query.valueChanges, { initialValue: '' });
  private readonly filter = toSignal(this.status.valueChanges, { initialValue: 'all' });
  protected readonly visible = computed(() => {
    const needle = this.search().trim().toLowerCase();
    const filter = this.filter();
    return this.customers().filter(
      row =>
        row.name.toLowerCase().includes(needle) &&
        (filter === 'all' || row.active === (filter === 'active'))
    );
  });

  protected readonly target = signal<Customer | null>(null);
  protected readonly confirming = signal(false);
  protected readonly activity = signal('Nothing yet.');

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    owner: new FormControl('', { nonNullable: true, validators: Validators.required }),
    city: new FormControl<string | null>(null),
    active: new FormControl(true, { nonNullable: true }),
    backup: new FormControl<string | null>(null),
  });
  private editing = 0;
  private failNextSave = true;
  protected readonly saving = signal(false);
  protected readonly failure = signal('');

  protected readonly cities = signal<string[]>(CITIES);
  protected readonly searching = signal(false);
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.saveTimer);
      clearTimeout(this.searchTimer);
    });
  }

  protected startEdit(row: Customer): void {
    clearTimeout(this.saveTimer);
    this.editing = row.id;
    this.saving.set(false);
    this.failure.set('');
    this.cities.set(CITIES);
    this.form.reset(row);
  }

  protected searchCities(query: string): void {
    clearTimeout(this.searchTimer);
    this.searching.set(true);
    this.searchTimer = setTimeout(async () => {
      // A test can hold the answer until it has the pointer where it needs it.
      await (globalThis as { heldSearch?: Promise<void> }).heldSearch;
      const needle = query.trim().toLowerCase();
      // The field also reports the selected label it writes back: that shows the whole list.
      this.cities.set(
        CITIES.includes(query) ? CITIES : CITIES.filter(c => c.toLowerCase().includes(needle))
      );
      this.searching.set(false);
    }, SEARCH_DELAY);
  }

  protected save(close: (result?: unknown) => void): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.saving.set(true);
    this.failure.set('');
    this.saveTimer = setTimeout(() => {
      this.saving.set(false);
      if (this.failNextSave) {
        this.failNextSave = false;
        this.failure.set('The server did not answer. Your changes are still here.');
        return;
      }
      const values = this.form.getRawValue();
      this.customers.update(rows =>
        rows.map(row => (row.id === this.editing ? { ...row, ...values } : row))
      );
      this.activity.set(`Saved ${values.name}`);
      this.toast.success('Customer saved');
      close();
    }, SAVE_DELAY);
  }

  protected duplicate(): void {
    const row = this.target();
    if (!row) return;
    this.customers.update(rows => [
      ...rows,
      { ...row, id: Math.max(...rows.map(r => r.id)) + 1, name: `${row.name} (copy)` },
    ]);
  }

  protected afterConfirm(result: unknown): void {
    const row = this.target();
    if (result !== 'delete' || !row) return;
    this.customers.update(rows => rows.filter(r => r.id !== row.id));
    this.activity.set(`Deleted ${row.name}`);
    this.toast.success('Customer deleted');
    // The row, and with it the button that opened the menu, is gone: put focus somewhere known.
    this.heading().nativeElement.focus();
  }

  protected toggleDark(): void {
    this.document.documentElement.classList.toggle('dark');
  }

  protected nextColor(): void {
    const colors = ['volt', 'ember', 'glacier'];
    const root = this.document.documentElement;
    const current = colors.indexOf(root.dataset['color'] ?? 'volt');
    root.dataset['color'] = colors[(current + 1) % colors.length];
  }

  protected toggleLabels(): void {
    this.locale.update(locale => (locale === 'en' ? 'long' : 'en'));
  }

  protected toggleDirection(): void {
    const root = this.document.documentElement;
    root.dir = root.dir === 'rtl' ? 'ltr' : 'rtl';
  }
}
