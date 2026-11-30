import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminSettings } from '../../../starters/admin-starter/admin-settings';

/** A page of the admin starter preview, rendered by the starter's own shell. */
@Component({
  selector: 'app-starter-admin-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdminSettings],
  template: `<app-admin-settings />`,
})
export default class StarterAdminSettingsPage {}
