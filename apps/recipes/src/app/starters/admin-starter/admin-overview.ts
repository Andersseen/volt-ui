import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  type TemplateRef,
  viewChild,
} from '@angular/core';
import {
  VoltAlert,
  VoltAlertDescription,
  VoltAlertTitle,
  VoltAvatar,
  VoltAvatarFallback,
  VoltCard,
  VoltDialogContent,
  VoltDialogDescription,
  VoltDialogOverlay,
  VoltDialogService,
  VoltDialogTitle,
  VoltNativeButton,
  VoltSkeleton,
} from 'volt';
import { PageHeader } from '../../blocks/page-header/page-header';
import { AdminDataSource, type DemoScenario, type Overview } from './admin-starter.data';

/**
 * The dashboard overview: KPIs and recent activity, with every state a real request has — loading
 * (skeletons), empty (no activity yet), error (an alert with Retry) — and one overlay (the invite
 * dialog). Data comes from `AdminDataSource`; `scenario` exists only to demonstrate the states.
 */
@Component({
  selector: 'app-admin-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    VoltAlert,
    VoltAlertTitle,
    VoltAlertDescription,
    VoltAvatar,
    VoltAvatarFallback,
    VoltCard,
    VoltDialogOverlay,
    VoltDialogContent,
    VoltDialogTitle,
    VoltDialogDescription,
    VoltNativeButton,
    VoltSkeleton,
  ],
  host: { class: 'block space-y-6' },
  template: `
    <app-page-header
      title="Overview"
      description="How the workspace is doing this month."
      [breadcrumbs]="[]"
      [primary]="{ id: 'invite', label: 'Invite teammate' }"
      [secondary]="[{ id: 'reload', label: 'Reload', disabled: loading() }]"
      (action)="onAction($event)"
    />

    @if (error(); as message) {
      <volt-alert variant="destructive" role="alert">
        <volt-alert-title>Overview unavailable</volt-alert-title>
        <volt-alert-description>
          {{ message }}
          <button
            voltButton
            variant="outline"
            size="sm"
            type="button"
            class="mt-3"
            (click)="load()"
          >
            Retry
          </button>
        </volt-alert-description>
      </volt-alert>
    }

    <section aria-labelledby="kpis-heading" [attr.aria-busy]="loading()">
      <h2 id="kpis-heading" class="sr-only">Key figures</h2>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @if (overview(); as data) {
          @for (kpi of data.kpis; track kpi.label) {
            <volt-card class="p-4">
              <p class="text-sm text-muted-foreground">{{ kpi.label }}</p>
              <p class="mt-1 text-2xl font-bold tracking-tight tabular-nums">{{ kpi.value }}</p>
              <p
                class="mt-1 text-xs"
                [class]="kpi.trend === 'up' ? 'text-success' : 'text-warning'"
              >
                {{ kpi.change }}
              </p>
            </volt-card>
          }
        } @else if (loading()) {
          @for (i of [1, 2, 3, 4]; track i) {
            <volt-card class="space-y-2 p-4">
              <volt-skeleton class="h-4 w-24" />
              <volt-skeleton class="h-7 w-20" />
              <volt-skeleton class="h-3 w-28" />
            </volt-card>
          }
        }
      </div>
    </section>

    <section aria-labelledby="activity-heading" class="space-y-3">
      <h2 id="activity-heading" class="text-lg font-semibold tracking-tight">Recent activity</h2>
      <volt-card class="p-2">
        @if (overview(); as data) {
          @if (data.activity.length) {
            <ul class="divide-y divide-border">
              @for (item of data.activity; track item.id) {
                <li class="flex items-center gap-3 px-2 py-3">
                  <volt-avatar class="size-8">
                    <volt-avatar-fallback class="text-[10px]">{{
                      item.initials
                    }}</volt-avatar-fallback>
                  </volt-avatar>
                  <p class="min-w-0 flex-1 text-sm">
                    <span class="font-medium">{{ item.who }}</span> {{ item.what }}
                  </p>
                  <span class="shrink-0 text-xs text-muted-foreground">{{ item.when }}</span>
                </li>
              }
            </ul>
          } @else {
            <div class="px-4 py-10 text-center">
              <p class="font-medium">No activity yet</p>
              <p class="mt-1 text-sm text-muted-foreground">
                Invite a teammate or create a project and it will show up here.
              </p>
            </div>
          }
        } @else if (loading()) {
          <div class="space-y-3 p-2" aria-hidden="true">
            @for (i of [1, 2, 3]; track i) {
              <volt-skeleton class="h-8 w-full" />
            }
          </div>
        }
      </volt-card>
    </section>

    <ng-template #invite let-close="close">
      <div voltDialogOverlay></div>
      <form voltDialogContent (submit)="$event.preventDefault(); close()">
        <h2 voltDialogTitle>Invite a teammate</h2>
        <p voltDialogDescription>
          Invitations are sent by your application; connect this form to your own service.
        </p>
        <div class="mt-4 flex justify-end gap-2">
          <button voltButton variant="outline" type="button" (click)="close()">Cancel</button>
          <button voltButton type="submit">Send invite</button>
        </div>
      </form>
    </ng-template>
  `,
})
export class AdminOverview {
  private readonly data = inject(AdminDataSource);
  private readonly dialogs = inject(VoltDialogService);
  private readonly invite = viewChild.required<TemplateRef<unknown>>('invite');

  /** Demonstration only: `empty` and `error` show the other states. */
  readonly scenario = input<DemoScenario>('ok');

  protected readonly overview = signal<Overview | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    // Requests start in the browser; the server renders the loading state.
    afterNextRender(() => void this.load());
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.overview.set(await this.data.loadOverview(this.scenario()));
    } catch (err) {
      this.overview.set(null);
      this.error.set(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      this.loading.set(false);
    }
  }

  /** Page header actions. Focus returns to the pressed button when the dialog closes. */
  protected onAction(id: string): void {
    if (id === 'reload') void this.load();
    if (id === 'invite') this.dialogs.open(this.invite());
  }
}
