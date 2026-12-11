import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LmnArrowDownIcon, LmnEyeIcon } from 'lumen-icons';
import {
  VoltBreadcrumbItem,
  VoltBreadcrumbList,
  VoltBreadcrumbs,
  VoltBreadcrumbSeparator,
  VoltNativeBreadcrumbLink,
  VoltNativeButton,
} from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

/** One step back up the catalog: a listing, or a listing filtered to the entry's category. */
export interface ShowcaseTrailStep {
  readonly label: string;
  /** A route in this application, not yet localized. */
  readonly path: string;
  readonly queryParams?: Record<string, string>;
}

/** The in-page sections the header's two actions lead to. */
export const SHOWCASE_PREVIEW_ID = 'preview';
export const SHOWCASE_USE_ID = 'use';

/**
 * The top of every block, layout, pattern and starter page: where it sits in the catalog, its
 * name, and the two things a visitor came to do — look at it, or take it.
 *
 * The actions used to be absent: "use" meant scrolling past the full live demo to find the CLI
 * command and the source, about 2,500 px down on a phone. They are in-page links (real anchors to
 * `#preview` and `#use`) so they work with middle-click, history and the router's anchor scrolling.
 * The return path is a breadcrumb back to the listing — filtered to the entry's category when it
 * has one — rather than relying on the browser's Back button alone.
 */
@Component({
  selector: 'app-showcase-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LmnArrowDownIcon,
    LmnEyeIcon,
    VoltBreadcrumbs,
    VoltBreadcrumbList,
    VoltBreadcrumbItem,
    VoltBreadcrumbSeparator,
    VoltNativeBreadcrumbLink,
    VoltNativeButton,
  ],
  host: { class: 'block' },
  template: `
    <volt-breadcrumbs [ariaLabel]="t('ui.docs.breadcrumb')">
      <volt-breadcrumb-list class="text-xs">
        @for (step of trail(); track step.label; let last = $last) {
          <volt-breadcrumb-item>
            <a
              voltBreadcrumbLink
              [routerLink]="path(step.path)"
              [queryParams]="step.queryParams ?? null"
              >{{ step.label }}</a
            >
          </volt-breadcrumb-item>
          @if (!last) {
            <volt-breadcrumb-separator />
          }
        }
      </volt-breadcrumb-list>
    </volt-breadcrumbs>

    <h1 class="mt-3 text-3xl font-bold tracking-tight">{{ title() }}</h1>
    @if (tagline()) {
      <p class="mt-2 text-lg text-muted-foreground">{{ tagline() }}</p>
    }

    <div class="mt-5 flex flex-wrap gap-2" data-testid="showcase-actions">
      <a
        voltButton
        size="sm"
        [routerLink]="[]"
        [fragment]="previewId"
        queryParamsHandling="preserve"
      >
        <lmn-eye [size]="16" />
        {{ t('ui.codePanel.preview') }}
      </a>
      <a
        voltButton
        size="sm"
        variant="outline"
        [routerLink]="[]"
        [fragment]="useId"
        queryParamsHandling="preserve"
      >
        <lmn-arrow-down [size]="16" />
        {{ useLabel() }}
      </a>
    </div>
  `,
})
export class ShowcaseHeader {
  private readonly translations = injectAppI18n();
  protected readonly t = this.translations.t;
  protected readonly path = this.translations.path;

  readonly title = input.required<string>();
  readonly tagline = input<string>('');
  /** From the listing down to the entry's category; the entry itself is the heading. */
  readonly trail = input.required<readonly ShowcaseTrailStep[]>();
  /** "Use this block", "Use this layout"… the noun matters: a starter is not a block. */
  readonly useLabel = input.required<string>();

  protected readonly previewId = SHOWCASE_PREVIEW_ID;
  protected readonly useId = SHOWCASE_USE_ID;
}
