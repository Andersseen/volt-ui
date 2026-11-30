import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminStarter } from '../../starters/admin-starter/admin-starter';
import { StarterShowcase } from '../../components/starter-showcase';
import { starterBySlug } from '../../lib/starters-metadata';

/**
 * The admin starter running: its shell renders this route's children (`admin/*.page.ts`), so the
 * sidebar links really navigate, exactly as `ADMIN_STARTER_ROUTES` does in an application.
 */
@Component({
  selector: 'app-starter-admin-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StarterShowcase, AdminStarter],
  template: `
    <div class="mx-auto w-full max-w-[90rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <app-starter-showcase [starter]="starter">
        <app-admin-starter class="min-h-[44rem]" />
      </app-starter-showcase>
    </div>
  `,
})
export default class StarterAdminPage {
  protected readonly starter = starterBySlug('admin');
}
