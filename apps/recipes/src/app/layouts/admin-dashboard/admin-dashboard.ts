import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  LmnGridIcon,
  LmnHomeIcon,
  LmnMailIcon,
  LmnMenuIcon,
  LmnSettingsIcon,
  LmnUserIcon,
} from 'lumen-icons';
import {
  VoltAvatar,
  VoltAvatarFallback,
  VoltBadge,
  VoltBreadcrumbItem,
  VoltBreadcrumbLink,
  VoltBreadcrumbList,
  VoltBreadcrumbPage,
  VoltBreadcrumbSeparator,
  VoltBreadcrumbs,
  VoltCard,
  VoltNativeButton,
  VoltInput,
  VoltSeparator,
  VoltSidebar,
  VoltSidebarContent,
  VoltSidebarFooter,
  VoltSidebarGroup,
  VoltSidebarHeader,
  VoltSidebarItem,
  VoltSidebarService,
  VoltTable,
  VoltTableBody,
  VoltTableCell,
  VoltTableHead,
  VoltTableHeader,
  VoltTableRow,
  VoltToggleGroup,
  VoltToggleGroupItem,
} from 'volt';

// Sample content: the figures, names, quotes and prices in this file are invented.
// Replace them with your own before you publish.

interface NavItem {
  readonly label: string;
  readonly icon: 'home' | 'grid' | 'user' | 'mail' | 'settings';
  readonly route: string;
  readonly badge?: string;
}

interface Order {
  readonly id: string;
  readonly customer: string;
  readonly initials: string;
  readonly status: 'Completed' | 'Processing' | 'Cancelled';
  readonly amount: string;
}

/**
 * The structure of an admin application, without a brand: a sidebar that collapses, a top bar with the
 * trail, and a content area with filters over a table. For a finished dashboard with figures and a
 * chart, use the dashboard block.
 *
 * To adapt it, replace `navigation` and `orders` with your data and point the routes at your own
 * pages. `rows` filters in the browser; with more than a few hundred rows, send `query` and `status`
 * to your server instead.
 */
@Component({
  selector: 'app-admin-dashboard-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltSidebar,
    VoltSidebarHeader,
    VoltSidebarContent,
    VoltSidebarGroup,
    VoltSidebarItem,
    VoltSidebarFooter,
    VoltAvatar,
    VoltAvatarFallback,
    VoltSeparator,
    VoltBadge,
    VoltBreadcrumbItem,
    VoltBreadcrumbLink,
    VoltBreadcrumbList,
    VoltBreadcrumbPage,
    VoltBreadcrumbSeparator,
    VoltBreadcrumbs,
    VoltNativeButton,
    VoltCard,
    VoltInput,
    VoltTable,
    VoltTableHeader,
    VoltTableBody,
    VoltTableRow,
    VoltTableHead,
    VoltTableCell,
    VoltToggleGroup,
    VoltToggleGroupItem,
    LmnHomeIcon,
    LmnGridIcon,
    LmnUserIcon,
    LmnMailIcon,
    LmnSettingsIcon,
    LmnMenuIcon,
  ],
  template: `
    <!-- The height is fixed for the preview. In your app use h-screen and drop the border. -->
    <div class="relative flex h-[640px] overflow-hidden border border-border bg-background">
      <div class="absolute left-4 top-3 z-10 md:hidden">
        <button
          voltButton
          variant="outline"
          size="icon"
          aria-label="Open navigation"
          [attr.aria-expanded]="sidebar.isMobileOpen()"
          (click)="sidebar.toggleMobile()"
        >
          <lmn-menu [size]="16" />
        </button>
      </div>

      <volt-sidebar>
        <volt-sidebar-header>
          <div class="flex h-full items-center gap-2 overflow-hidden">
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
            >
              A
            </span>
            @if (!sidebar.isCollapsed()) {
              <span class="truncate text-sm font-semibold">Your app</span>
            }
          </div>
        </volt-sidebar-header>

        <volt-sidebar-content>
          @for (group of navigation; track group.heading; let last = $last) {
            <volt-sidebar-group [label]="group.heading">
              @for (item of group.items; track item.label) {
                <!-- Point these at your own routes. They resolve to this page here so the
                     demo has somewhere to go. -->
                <volt-sidebar-item [routerLink]="item.route" [label]="item.label">
                  @switch (item.icon) {
                    @case ('home') {
                      <lmn-home slot="icon" [size]="16" />
                    }
                    @case ('grid') {
                      <lmn-grid slot="icon" [size]="16" />
                    }
                    @case ('user') {
                      <lmn-user slot="icon" [size]="16" />
                    }
                    @case ('mail') {
                      <lmn-mail slot="icon" [size]="16" />
                    }
                    @case ('settings') {
                      <lmn-settings slot="icon" [size]="16" />
                    }
                  }
                  @if (item.badge) {
                    <span
                      slot="trailing"
                      class="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground"
                    >
                      {{ item.badge }}
                    </span>
                  }
                </volt-sidebar-item>
              }
            </volt-sidebar-group>

            @if (!last) {
              <div class="my-2 px-3"><volt-separator /></div>
            }
          }
        </volt-sidebar-content>

        <volt-sidebar-footer>
          <div class="flex items-center gap-3">
            <volt-avatar>
              <volt-avatar-fallback class="text-xs">AD</volt-avatar-fallback>
            </volt-avatar>
            @if (!sidebar.isCollapsed()) {
              <div class="flex flex-col truncate">
                <span class="truncate text-sm font-medium">Admin User</span>
                <span class="truncate text-xs text-muted-foreground">admin&#64;example.com</span>
              </div>
            }
          </div>
        </volt-sidebar-footer>
      </volt-sidebar>

      <div class="flex min-w-0 flex-1 flex-col">
        <!-- Top bar: collapse control, breadcrumb, and whatever your app puts on the right. -->
        <header class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4 md:px-6">
          <button
            voltButton
            variant="ghost"
            size="icon"
            class="hidden h-8 w-8 md:inline-flex"
            aria-label="Toggle sidebar"
            (click)="sidebar.toggleCollapse()"
          >
            <lmn-menu [size]="16" />
          </button>

          <volt-breadcrumbs class="hidden min-w-0 md:block">
            <volt-breadcrumb-list>
              <volt-breadcrumb-item>
                <volt-breadcrumb-link href="#">Dashboard</volt-breadcrumb-link>
              </volt-breadcrumb-item>
              <volt-breadcrumb-separator />
              <volt-breadcrumb-item>
                <volt-breadcrumb-page>Overview</volt-breadcrumb-page>
              </volt-breadcrumb-item>
            </volt-breadcrumb-list>
          </volt-breadcrumbs>

          <div class="ml-auto flex items-center gap-2">
            <volt-input
              class="hidden w-56 sm:block"
              placeholder="Search everything"
              ariaLabel="Search"
            />
            <volt-avatar class="md:hidden">
              <volt-avatar-fallback class="text-xs">AD</volt-avatar-fallback>
            </volt-avatar>
          </div>
        </header>

        <!-- Content area. This is the part you replace. -->
        <main class="min-h-0 flex-1 space-y-6 overflow-auto bg-muted/20 p-4 md:p-6">
          <!-- Page heading and the actions that belong to the whole page. Long translated titles
               wrap instead of pushing the actions off screen. -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h1 class="min-w-0 text-balance text-2xl font-semibold tracking-tight">Overview</h1>
            <div class="flex flex-wrap gap-2">
              <button voltButton variant="outline" size="sm" type="button">Export</button>
              <button voltButton size="sm" type="button">New order</button>
            </div>
          </div>

          <section class="space-y-4">
            <h2 id="recent-orders" class="text-lg font-semibold tracking-tight">Recent orders</h2>

            <div class="flex flex-wrap items-center gap-3">
              <div class="w-full sm:w-64">
                <volt-input
                  placeholder="Order or customer"
                  ariaLabel="Filter orders"
                  [(value)]="query"
                />
              </div>
              <volt-toggle-group
                type="single"
                class="flex-wrap"
                [allowDeselection]="false"
                [value]="[status()]"
                (valueChange)="pick($event)"
                aria-label="Status"
              >
                @for (option of statuses; track option) {
                  <volt-toggle-group-item [value]="option" size="sm">{{
                    option
                  }}</volt-toggle-group-item>
                }
              </volt-toggle-group>
              <p class="ml-auto text-sm text-muted-foreground" role="status">
                {{ rows().length }} of {{ orders.length }}
              </p>
            </div>

            <volt-card class="overflow-hidden">
              <!-- Focusable and named so a keyboard user can scroll a table that is wider than a
                   phone; without tabindex the overflow is reachable by mouse only. -->
              <div
                class="overflow-x-auto"
                role="region"
                aria-labelledby="recent-orders"
                tabindex="0"
              >
                <volt-table>
                  <volt-table-header>
                    <volt-table-row>
                      <volt-table-head>Order</volt-table-head>
                      <volt-table-head>Customer</volt-table-head>
                      <volt-table-head>Status</volt-table-head>
                      <volt-table-head class="text-right">Amount</volt-table-head>
                    </volt-table-row>
                  </volt-table-header>
                  <volt-table-body>
                    @for (order of rows(); track order.id) {
                      <volt-table-row>
                        <volt-table-cell class="font-medium">{{ order.id }}</volt-table-cell>
                        <volt-table-cell>
                          <div class="flex items-center gap-2">
                            <volt-avatar class="h-7 w-7">
                              <volt-avatar-fallback class="text-[10px]">
                                {{ order.initials }}
                              </volt-avatar-fallback>
                            </volt-avatar>
                            <span class="text-sm">{{ order.customer }}</span>
                          </div>
                        </volt-table-cell>
                        <volt-table-cell>
                          <volt-badge [variant]="badgeVariant(order.status)">
                            {{ order.status }}
                          </volt-badge>
                        </volt-table-cell>
                        <volt-table-cell class="text-right tabular-nums">
                          {{ order.amount }}
                        </volt-table-cell>
                      </volt-table-row>
                    } @empty {
                      <volt-table-row>
                        <volt-table-cell [attr.colspan]="4" class="text-muted-foreground">
                          No order matches these filters.
                        </volt-table-cell>
                      </volt-table-row>
                    }
                  </volt-table-body>
                </volt-table>
              </div>
            </volt-card>
          </section>
        </main>
      </div>
    </div>
  `,
})
export class AdminDashboardLayout {
  protected readonly sidebar = inject(VoltSidebarService);

  protected readonly navigation: readonly { heading: string; items: readonly NavItem[] }[] = [
    {
      heading: 'Overview',
      items: [
        { label: 'Dashboard', icon: 'home', route: '/layouts/admin-dashboard' },
        { label: 'Analytics', icon: 'grid', route: '/layouts/analytics' },
      ],
    },
    {
      heading: 'Management',
      items: [
        { label: 'Customers', icon: 'user', route: '/layouts/profile' },
        { label: 'Messages', icon: 'mail', route: '/layouts/chat', badge: '12' },
        { label: 'Settings', icon: 'settings', route: '/layouts/settings' },
      ],
    },
  ];

  protected readonly orders: readonly Order[] = [
    {
      id: '#ORD-7352',
      customer: 'John Doe',
      initials: 'JD',
      status: 'Completed',
      amount: '$250.00',
    },
    {
      id: '#ORD-7353',
      customer: 'Sarah Miller',
      initials: 'SM',
      status: 'Processing',
      amount: '$150.00',
    },
    {
      id: '#ORD-7354',
      customer: 'Mike Kim',
      initials: 'MK',
      status: 'Cancelled',
      amount: '$450.00',
    },
    {
      id: '#ORD-7355',
      customer: 'Anna Lee',
      initials: 'AL',
      status: 'Completed',
      amount: '$890.00',
    },
  ];

  protected readonly statuses = ['All', 'Completed', 'Processing', 'Cancelled'];
  protected readonly status = signal('All');
  protected readonly query = signal('');

  protected readonly rows = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.orders.filter(
      order =>
        (this.status() === 'All' || order.status === this.status()) &&
        `${order.id} ${order.customer}`.toLowerCase().includes(query)
    );
  });

  protected pick(value: readonly string[]): void {
    if (value[0]) this.status.set(value[0]);
  }

  protected badgeVariant(status: Order['status']): 'solid' | 'secondary' | 'destructive' {
    switch (status) {
      case 'Completed':
        return 'solid';
      case 'Processing':
        return 'secondary';
      case 'Cancelled':
        return 'destructive';
    }
  }
}
