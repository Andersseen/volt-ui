import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeader } from '../../blocks/page-header/page-header';
import { SettingsFormRecipe } from '../../patterns/settings-form/settings-form';

/**
 * Settings page: the page header over the settings-form pattern. Validation, the single in-flight
 * save and recovery after a failure come from the pattern; connect your own save by passing
 * `[save]="yourSave"` (a `(value) => Promise<Settings>`).
 */
@Component({
  selector: 'app-admin-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, SettingsFormRecipe],
  host: { class: 'block space-y-6' },
  template: `
    <app-page-header
      title="Settings"
      description="Workspace profile and notification preferences."
      [breadcrumbs]="[]"
      [primary]="null"
      [secondary]="[]"
    />
    <div class="max-w-2xl">
      <app-settings-form-recipe />
    </div>
  `,
})
export class AdminSettings {}
