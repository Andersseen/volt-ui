import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet, type CanMatchFn } from '@angular/router';
import type { RouteMeta } from '@analogjs/router';
import { DocsPageShell } from '../components/docs-page-shell';
import { COMPONENTS_SIDEBAR } from '../lib/docs-sidebar';
import { injectAppI18n } from '@shared/i18n/i18n';

/**
 * This layout only holds `/docs/components/**`. Both route groups are path-less and Analog's sort of
 * equal segments depends on the JavaScript engine: in Firefox this one came first, took the bare
 * `/docs` and rendered empty instead of the redirect in `(getting-started)/docs/index.page.ts`.
 */
const holdsTheUrl: CanMatchFn = (_route, segments) =>
  segments.some(segment => segment.path === 'components');

export const routeMeta: RouteMeta = {
  canMatch: [holdsTheUrl],
};

@Component({
  selector: 'app-components-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, DocsPageShell],
  template: `
    <app-docs-page-shell
      [title]="t('components.index.title')"
      [browseLabel]="t('catalog.browse')"
      [groups]="groups"
    >
      <router-outlet />
    </app-docs-page-shell>
  `,
})
export default class ComponentsLayout {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  /** Shared with the Doqs pages (`doqs/doq-host-layout.ts`), so both list every component. */
  readonly groups = COMPONENTS_SIDEBAR;
}
