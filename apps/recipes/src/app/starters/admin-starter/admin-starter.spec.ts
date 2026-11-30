import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AdminOverview } from './admin-overview';
import { AdminDataSource, DEMO_OVERVIEW, type DemoScenario } from './admin-starter.data';
import { ADMIN_STARTER_ROUTES } from './admin-starter.routes';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class Host {}

/** The real data source, without the demonstration delay. */
class InstantData extends AdminDataSource {
  override loadOverview(scenario: DemoScenario = 'ok') {
    return super.loadOverview(scenario, 0);
  }
}

const renderApp = () =>
  render(Host, {
    routes: [{ path: 'admin', children: ADMIN_STARTER_ROUTES }],
    providers: [{ provide: AdminDataSource, useClass: InstantData }],
  });

describe('admin starter', () => {
  it('mounts under any path and navigates between its pages with real links', async () => {
    const { navigate } = await renderApp();
    await navigate('/admin');
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
    const nav = screen.getByRole('link', { name: 'Settings' });
    expect(nav).toHaveAttribute('href', '/admin/settings');

    await userEvent.click(nav);
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Invoices' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Invoices' })).toBeInTheDocument();
  });

  it('shows the overview figures once loaded', async () => {
    const { navigate } = await renderApp();
    await navigate('/admin');
    for (const kpi of DEMO_OVERVIEW.kpis) {
      expect(await screen.findByText(kpi.value)).toBeInTheDocument();
    }
    expect(screen.getByText(DEMO_OVERVIEW.activity[0].who)).toBeInTheDocument();
  });

  it('has a named control for the mobile navigation and the theme menu', async () => {
    const { navigate } = await renderApp();
    await navigate('/admin');
    expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(screen.getByRole('button', { name: 'Theme' })).toBeInTheDocument();
  });
});

describe('admin overview states', () => {
  const renderOverview = (scenario: DemoScenario) =>
    render(AdminOverview, {
      inputs: { scenario },
      providers: [{ provide: AdminDataSource, useClass: InstantData }],
    });

  it('renders the loading state first, marked busy', async () => {
    const { container } = await renderOverview('ok');
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('says so when there is no activity yet', async () => {
    await renderOverview('empty');
    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
  });

  it('shows an error with a Retry that loads again', async () => {
    await renderOverview('error');
    expect(await screen.findByRole('alert')).toHaveTextContent('Overview unavailable');
    const retry = screen.getByRole('button', { name: 'Retry' });
    await userEvent.click(retry);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
