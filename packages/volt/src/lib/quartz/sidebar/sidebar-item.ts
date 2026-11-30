import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { VoltTooltip } from '../tooltip';
import { forwardClassFromHost } from '../../host-forwarding';
import { cn } from '../../utils';
import { VoltSidebarService } from '../../layouts/sidebar/sidebar.service';

// Quartz-entry sidebar link: the same component as the ng-primitives one, with the Quartz tooltip
// that names it while the sidebar is collapsed. The rest of the layout has no headless behaviour and
// is shared (`layouts/sidebar`).
@Component({
  selector: 'volt-sidebar-item',
  imports: [RouterLink, RouterLinkActive, VoltTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!--
      A single anchor renders both modes on purpose. Angular assigns projected nodes to a
      slot at compile time, so duplicating <ng-content select="[slot=icon]"> across two
      branches binds the icon to whichever branch is declared first and leaves the other
      one empty. One anchor => one slot per name, and the routing bindings stay in sync.
    -->
    <a
      [voltTooltip]="label()"
      placement="right"
      [disabled]="!sidebarService.isCollapsed()"
      [attr.aria-label]="sidebarService.isCollapsed() ? label() : null"
      [routerLink]="routerLink()"
      [queryParams]="queryParams()"
      routerLinkActive="bg-accent !text-accent-foreground font-medium ring-1 ring-inset ring-ring active"
      ariaCurrentWhenActive="page"
      [routerLinkActiveOptions]="{ exact: exact() }"
      [class]="classes()"
      [class.justify-center]="sidebarService.isCollapsed()"
      [class.gap-3]="!sidebarService.isCollapsed()"
      [class.px-3]="!sidebarService.isCollapsed()"
      [class.text-sm]="!sidebarService.isCollapsed()"
      (click)="sidebarService.setMobileOpen(false)"
    >
      <ng-content select="[slot=icon]" />

      @if (sidebarService.isCollapsed()) {
        <div
          class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-0 bg-primary rounded-r-md transition-all group-hover:h-4 [.active_&]:h-6"
        ></div>
      } @else {
        <span class="flex-1 truncate">{{ label() }}</span>
        <ng-content select="[slot=trailing]" />
      }
    </a>
  `,
})
export class VoltSidebarItem {
  readonly routerLink = input.required<string>();
  readonly queryParams = input<Record<string, string> | undefined>(undefined);
  readonly label = input.required<string>();
  readonly exact = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Classes for the link, merged over the defaults with `cn()`. */
  readonly class = input<string>('');

  protected readonly sidebarService = inject(VoltSidebarService);

  protected readonly classes = computed(() =>
    cn(
      'flex h-10 w-full items-center rounded-md text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/50 group relative',
      this.class()
    )
  );

  constructor() {
    forwardClassFromHost();
  }
}
