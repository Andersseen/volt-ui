import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VoltButton } from '@voltui/components';

/**
 * The Quickstart's expected result: the one Button its steps render, with the default theme. The
 * page shows the same markup in both distribution modes (`ui-button` copied, `volt-button`
 * installed); they render the same element and classes, so one specimen stands for both.
 */
@Component({
  selector: 'app-quickstart-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltButton],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-3 py-6">
      <volt-button>Save changes</volt-button>
      <volt-button variant="outline">Cancel</volt-button>
    </div>
  `,
})
export class QuickstartButton {}
