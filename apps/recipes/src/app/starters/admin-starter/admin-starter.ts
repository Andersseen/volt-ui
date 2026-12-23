import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LmnGridIcon, LmnHomeIcon, LmnMenuIcon, LmnSettingsIcon } from 'lumen-icons';
import {
  VoltAvatar,
  VoltAvatarFallback,
  VoltDropdownMenu,
  VoltDropdownMenuItem,
  VoltDropdownMenuLabel,
  VoltDropdownMenuSeparator,
  VoltDropdownMenuTrigger,
  VoltNativeButton,
  VoltSidebar,
  VoltSidebarContent,
  VoltSidebarFooter,
  VoltSidebarGroup,
  VoltSidebarHeader,
  VoltSidebarItem,
  VoltSidebarService,
} from 'volt';
import {
  ADMIN_STARTER_COLORS,
  ADMIN_STARTER_INITIAL_THEME,
  ADMIN_STARTER_STYLES,
  type AdminStarterTheme,
  injectApplyAdminStarterTheme,
} from './admin-starter.theme';

export interface AdminNavItem {
  readonly label: string;
  /** Relative to the route that renders the shell: `.` is the shell's own path. */
  readonly route: string;
  readonly icon: 'home' | 'grid' | 'settings';
  readonly exact?: boolean;
}

export const ADMIN_NAVIGATION: readonly AdminNavItem[] = [
  { label: 'Overview', route: '.', icon: 'home', exact: true },
  { label: 'Invoices', route: 'invoices', icon: 'grid' },
  { label: 'Settings', route: 'settings', icon: 'settings' },
];

/**
 * Admin application shell: a responsive sidebar (collapsible on desktop, a modal drawer on small
 * screens), a header with the theme menu and the account menu, and a `<router-outlet>` for the
 * pages in `admin-starter.routes.ts`.
 *
 * The shell owns layout only. Who the signed-in user is, what "Sign out" does and which sections
 * exist belong to your application: pass `account`, handle `signOut` in the menu, edit
 * `ADMIN_NAVIGATION`. Nothing here talks to a server.
 */
@Component({
  selector: 'app-admin-starter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    VoltSidebar,
    VoltSidebarHeader,
    VoltSidebarContent,
    VoltSidebarGroup,
    VoltSidebarItem,
    VoltSidebarFooter,
    VoltAvatar,
    VoltAvatarFallback,
    VoltNativeButton,
    VoltDropdownMenu,
    VoltDropdownMenuTrigger,
    VoltDropdownMenuItem,
    VoltDropdownMenuLabel,
    VoltDropdownMenuSeparator,
    LmnHomeIcon,
    LmnGridIcon,
    LmnSettingsIcon,
    LmnMenuIcon,
  ],
  host: { class: 'flex min-h-dvh bg-background text-foreground' },
  template: `
    <volt-sidebar>
      <volt-sidebar-header>
        <div class="flex h-full items-center gap-2 overflow-hidden">
          <span
            aria-hidden="true"
            class="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
          >
            {{ workspace().charAt(0) }}
          </span>
          @if (!sidebar.isCollapsed()) {
            <span class="truncate text-sm font-semibold">{{ workspace() }}</span>
          }
        </div>
      </volt-sidebar-header>

      <volt-sidebar-content>
        <volt-sidebar-group label="Workspace">
          @for (item of navigation(); track item.route) {
            <volt-sidebar-item
              [routerLink]="item.route"
              [label]="item.label"
              [exact]="!!item.exact"
            >
              @switch (item.icon) {
                @case ('home') {
                  <lmn-home slot="icon" [size]="16" />
                }
                @case ('grid') {
                  <lmn-grid slot="icon" [size]="16" />
                }
                @case ('settings') {
                  <lmn-settings slot="icon" [size]="16" />
                }
              }
            </volt-sidebar-item>
          }
        </volt-sidebar-group>
      </volt-sidebar-content>

      <volt-sidebar-footer>
        <div class="flex items-center gap-3">
          <volt-avatar>
            <volt-avatar-fallback class="text-xs">{{ account().initials }}</volt-avatar-fallback>
          </volt-avatar>
          @if (!sidebar.isCollapsed()) {
            <div class="flex min-w-0 flex-col">
              <span class="truncate text-sm font-medium">{{ account().name }}</span>
              <span class="truncate text-xs text-muted-foreground">{{ account().role }}</span>
            </div>
          }
        </div>
      </volt-sidebar-footer>
    </volt-sidebar>

    <div class="flex min-w-0 flex-1 flex-col">
      <header
        class="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-4 md:px-6"
      >
        <button
          voltButton
          variant="ghost"
          size="icon"
          type="button"
          class="md:hidden"
          aria-label="Open navigation"
          [attr.aria-expanded]="sidebar.isMobileOpen()"
          (click)="sidebar.toggleMobile()"
        >
          <lmn-menu [size]="16" />
        </button>
        <button
          voltButton
          variant="ghost"
          size="icon"
          type="button"
          class="hidden md:inline-flex"
          aria-label="Collapse navigation"
          [attr.aria-pressed]="sidebar.isCollapsed()"
          (click)="sidebar.toggleCollapse()"
        >
          <lmn-menu [size]="16" />
        </button>

        <div class="ml-auto flex items-center gap-2">
          <button
            voltButton
            variant="outline"
            size="sm"
            type="button"
            [voltDropdownMenu]="themeMenu"
          >
            Theme
          </button>
          <button
            voltButton
            variant="ghost"
            size="sm"
            type="button"
            [voltDropdownMenu]="accountMenu"
          >
            <volt-avatar class="size-7" aria-hidden="true">
              <volt-avatar-fallback class="text-[10px]">{{
                account().initials
              }}</volt-avatar-fallback>
            </volt-avatar>
            <span class="sr-only">Account: {{ account().name }}</span>
          </button>
        </div>
      </header>

      <main id="main" class="min-w-0 flex-1 bg-muted/20 p-4 md:p-6">
        <router-outlet />
      </main>
    </div>

    <ng-template #themeMenu>
      <volt-dropdown-menu>
        <volt-dropdown-menu-label>Palette</volt-dropdown-menu-label>
        @for (color of colors; track color) {
          <volt-dropdown-menu-item (click)="setTheme({ color })">
            {{ color }}{{ theme().color === color ? ' ✓' : '' }}
          </volt-dropdown-menu-item>
        }
        <volt-dropdown-menu-separator />
        <volt-dropdown-menu-label>Style</volt-dropdown-menu-label>
        @for (style of styles; track style) {
          <volt-dropdown-menu-item (click)="setTheme({ style })">
            {{ style }}{{ theme().style === style ? ' ✓' : '' }}
          </volt-dropdown-menu-item>
        }
        <volt-dropdown-menu-separator />
        <volt-dropdown-menu-item (click)="setTheme({ dark: !theme().dark })">
          {{ theme().dark ? 'Light mode' : 'Dark mode' }}
        </volt-dropdown-menu-item>
      </volt-dropdown-menu>
    </ng-template>

    <ng-template #accountMenu>
      <volt-dropdown-menu>
        <volt-dropdown-menu-label>{{ account().name }}</volt-dropdown-menu-label>
        <volt-dropdown-menu-separator />
        <!-- Connect these to your own profile page and authentication. -->
        <volt-dropdown-menu-item (click)="signOut.set(true)">Sign out</volt-dropdown-menu-item>
      </volt-dropdown-menu>
    </ng-template>

    @if (signOut()) {
      <p role="status" class="sr-only">Sign-out is handled by your application.</p>
    }
  `,
})
export class AdminStarter {
  protected readonly sidebar = inject(VoltSidebarService);
  private readonly apply = injectApplyAdminStarterTheme();

  readonly workspace = input('Harbor Roasters');
  readonly navigation = input<readonly AdminNavItem[]>(ADMIN_NAVIGATION);
  readonly account = input({ name: 'Avery Stone', initials: 'AS', role: 'Owner' });

  protected readonly colors = ADMIN_STARTER_COLORS;
  protected readonly styles = ADMIN_STARTER_STYLES;
  protected readonly theme = signal<AdminStarterTheme>(inject(ADMIN_STARTER_INITIAL_THEME));
  protected readonly signOut = signal(false);

  protected setTheme(change: AdminStarterTheme): void {
    this.theme.update(current => ({ ...current, ...change }));
    this.apply(this.theme());
  }
}
