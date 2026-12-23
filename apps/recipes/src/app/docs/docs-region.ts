import type { Route, UrlSegment } from '@angular/router';
import { doqPaths } from '../../doq.paths';

const base = doqPaths.basePath.split('/').filter(Boolean);
const prefixed: readonly string[] = doqPaths.i18n.locales
  .map(locale => locale.id)
  .filter(id => id !== doqPaths.i18n.defaultLocale);

/** `/docs`, `/docs/<guide>`, and the same under a locale prefix. */
function isDocumentation(segments: readonly UrlSegment[]): boolean {
  const offset = prefixed.includes(segments[0]?.path) ? 1 : 0;
  return base.every((part, index) => segments[offset + index]?.path === part);
}

/**
 * The one route the application registers eagerly for the guides. It consumes nothing and matches
 * only documentation URLs, so the Markdown reader (Doqs, `marked`, a YAML parser, the guides
 * themselves) is downloaded by a visitor who opens a guide and by nobody else.
 */
export const DOCS_REGION_ROUTE: Route = {
  matcher: segments => (isDocumentation(segments) ? { consumed: [] } : null),
  loadChildren: () => import('./docs.routes').then(m => m.DOCS_ROUTES),
};
