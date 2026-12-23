import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { toConsumerSource } from '../lib/snippets/consumer-source';
import source from '../blocks/contact-map/contact-map.ts?raw';
import dataSource from '../blocks/contact-map/contact-map.data.ts?raw';
import { DistributionModeStore } from '@shared/services/distribution-mode';
import { CompositionSource } from './composition-source';

const setup = () =>
  render(CompositionSource, {
    inputs: {
      entryId: 'blocks/contact-map',
      title: 'Block source',
      code: toConsumerSource(source),
      files: [{ name: 'contact-map.data.ts', code: dataSource }],
    },
  });

describe('CompositionSource', () => {
  it('package mode installs the package and every other package the files import', async () => {
    await setup();
    for (const major of [22, 21]) {
      expect(
        screen.getByText(`pnpm add @voltui/components @angular/cdk@${major} lumen-icons`)
      ).toBeInTheDocument();
    }
    expect(screen.queryByText(/src\/app\/contact-map/)).toBeNull();
  });

  it('copy mode: volt add, the other packages, and where the files go', async () => {
    const { fixture } = await setup();
    await userEvent.click(screen.getByText('CLI copy'));
    fixture.detectChanges();
    expect(screen.getByText(/^npx @voltui\/cli add /)).toBeInTheDocument();
    expect(screen.getByText('pnpm add lumen-icons')).toBeInTheDocument();
    expect(screen.getByText('src/app/contact-map/', { selector: 'code' })).toBeInTheDocument();
    // The supporting file follows the same choice, without a second switch.
    expect(screen.getAllByText('CLI copy')).toHaveLength(1);
    expect(fixture.debugElement.injector.get(DistributionModeStore).mode()).toBe('copy');
  });
});
