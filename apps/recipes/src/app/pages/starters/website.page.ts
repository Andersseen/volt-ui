import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WebsiteStarter } from '../../starters/website-starter/website-starter';
import { StarterShowcase } from '../../components/starter-showcase';
import { starterBySlug } from '../../lib/starters-metadata';

/** The product website starter running inside the page. */
@Component({
  selector: 'app-starter-website-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StarterShowcase, WebsiteStarter],
  template: `
    <div class="mx-auto w-full max-w-[90rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <app-starter-showcase [starter]="starter">
        <app-website-starter />
      </app-starter-showcase>
    </div>
  `,
})
export default class StarterWebsitePage {
  protected readonly starter = starterBySlug('website');
}
