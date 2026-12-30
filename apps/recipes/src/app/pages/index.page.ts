import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HomeBlocks } from '../components/home/home-blocks';
import { HomeCta } from '../components/home/home-cta';
import { HomeHero } from '../components/home/home-hero';
import { HomeShells } from '../components/home/home-shells';
import { HomeCommand } from '../components/home/home-command';

/**
 * Where a visitor lands, as a running order. Each section owns its copy and data in
 * `components/home/`, and every figure and card is read off the catalog, so the page cannot
 * promise something the site does not have.
 */
@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeHero, HomeCommand, HomeBlocks, HomeShells, HomeCta],
  template: `
    <div class="overflow-x-clip">
      <app-home-hero />
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-home-command />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-home-blocks />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-home-shells />
      }
      @defer (on immediate; hydrate on viewport({ rootMargin: '600px 0px' })) {
        <app-home-cta />
      }
    </div>
  `,
})
export default class HomePage {}
