import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BackendStore } from '@shared/services/backend-choice';
import { BADGE_API, TOOLTIP_API, type ComponentApi } from '../lib/api-reference.generated';
import { ApiReference } from './api-reference';

async function setup(data: ComponentApi, backend: 'ng-primitives' | 'quartz') {
  const view = await render(ApiReference, { inputs: { data } });
  TestBed.inject(BackendStore).set(backend);
  view.fixture.detectChanges();
  await view.fixture.whenStable();
  return view;
}

const inputNames = (container: Element) =>
  [...container.querySelectorAll('tbody tr td:first-child')].map(
    cell => cell.textContent?.trim().split(/\s+/)[0]
  );

describe('app-api-reference', () => {
  it('shows the default entry point and marks what Quartz does not have', async () => {
    const { container, fixture } = await setup(TOOLTIP_API, 'ng-primitives');

    expect(fixture.nativeElement).toHaveAttribute('data-api-backend', 'ng-primitives');
    expect(screen.getByTestId('api-backend-note')).toHaveTextContent('@voltui/components');
    expect(inputNames(container)).toContain('shift');
    const row = [...container.querySelectorAll('tr[data-only="default"]')].find(tr =>
      tr.textContent?.includes('showOnOverflow')
    );
    expect(row).toHaveTextContent('ng-primitives only');
    // The arrow is on both entries since Plan 19; what Quartz lacks is ng-primitives' own API.
    expect(screen.getByTestId('api-not-in-quartz')).toHaveTextContent('injectTooltipContext');
  });

  it('shows the Quartz entry point: its own inputs, never an ng-primitives only one', async () => {
    const { container, fixture } = await setup(TOOLTIP_API, 'quartz');

    expect(fixture.nativeElement).toHaveAttribute('data-api-backend', 'quartz');
    expect(screen.getByTestId('api-backend-note')).toHaveTextContent('@voltui/components/quartz');
    const names = inputNames(container);
    for (const shared of ['placement', 'shift', 'container']) expect(names).toContain(shared);
    for (const missing of ['showOnOverflow', 'useTextContent', 'trackPosition', 'cooldown']) {
      expect(names).not.toContain(missing);
    }
    expect(screen.getByTestId('api-not-in-quartz')).toHaveTextContent(
      '[voltTooltip] [showOnOverflow]'
    );
    // The arrow has its own section, with the same `padding` input as the default entry.
    expect(screen.getByText('VoltTooltipArrow', { selector: 'h3' })).toBeInTheDocument();
    expect(names).toContain('padding');
  });

  it('every row of the Quartz view exists in the generated Quartz API', async () => {
    const { container } = await setup(TOOLTIP_API, 'quartz');
    const quartz = TOOLTIP_API.quartz;
    if (quartz?.source !== 'own') throw new Error('the tooltip has a Quartz implementation');
    const known = new Set(
      quartz.directives
        .flatMap(directive => [...directive.inputs, ...directive.outputs])
        .map(row => row.name)
    );
    for (const name of inputNames(container)) expect(known).toContain(name);
  });

  it('says a shared family has one API for both backends', async () => {
    const { fixture } = await setup(BADGE_API, 'quartz');

    expect(fixture.nativeElement).toHaveAttribute('data-api-backend', 'shared');
    expect(screen.getByTestId('api-backend-note')).toHaveTextContent(
      'One implementation for both backends'
    );
    expect(screen.queryByTestId('api-not-in-quartz')).toBeNull();
  });
});
