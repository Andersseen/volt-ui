import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PricingTiers } from '../../../blocks/pricing-tiers/pricing-tiers';
import { BlockShowcase } from '../../../components/block-showcase';
import { blockBySlug } from '../../../lib/blocks-metadata';
import { toConsumerSource } from '../../../lib/snippets/consumer-source';
import source from '../../../blocks/pricing-tiers/pricing-tiers.ts?raw';

@Component({
  selector: 'app-docs-block-pricing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BlockShowcase, PricingTiers],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <app-pricing-tiers />
    </app-block-showcase>
  `,
})
export default class DocsBlockPricing {
  protected readonly block = blockBySlug('pricing');
  protected readonly code = toConsumerSource(source);
}
