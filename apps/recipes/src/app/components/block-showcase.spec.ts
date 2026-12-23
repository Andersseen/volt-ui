import { Component } from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CodeEditor } from '@shared/components/code-editor';
import { toConsumerSource } from '../lib/snippets/consumer-source';
import heroSource from '../blocks/hero-spotlight/hero-spotlight.ts?raw';
import en from '@shared/i18n/__fixtures__/en.json';
import { BlockShowcase } from './block-showcase';
import { blockBySlug } from '../lib/blocks-metadata';

@Component({
  imports: [BlockShowcase],
  template: `
    <app-block-showcase [block]="block" [code]="code">
      <p data-testid="projected">the live block</p>
    </app-block-showcase>
  `,
})
class Host {
  readonly block = blockBySlug('hero');
  readonly code = 'export class HeroSpotlight {}';
}

const renderHost = () => render(Host, { providers: [provideRouter([])] });

describe('BlockShowcase', () => {
  it('titles the page after the block and projects the live section', async () => {
    await renderHost();

    expect(screen.getByRole('heading', { level: 1, name: 'Hero Spotlight' })).toBeInTheDocument();
    expect(screen.getByTestId('projected')).toBeInTheDocument();
  });

  it('puts the way back and the two actions under the title, before the live demo', async () => {
    await renderHost();
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const category = screen.getByRole('link', { name: 'Hero' });

    expect(trail).toContainElement(screen.getByRole('link', { name: 'Blocks' }));
    expect(screen.getByRole('link', { name: 'Blocks' })).toHaveAttribute('href', '/blocks');
    expect(category).toHaveAttribute('href', '/blocks?category=hero');

    const preview = screen.getByRole('link', { name: 'Preview' });
    const use = screen.getByRole('link', { name: 'Use this block' });
    expect(preview.getAttribute('href')).toMatch(/#preview$/);
    expect(use.getAttribute('href')).toMatch(/#use$/);
    // The targets exist, and the actions come before the demo in reading order.
    expect(document.getElementById('preview')).toContainElement(screen.getByTestId('projected'));
    expect(document.getElementById('use')).not.toBeNull();
    expect(
      use.compareDocumentPosition(screen.getByTestId('projected')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('goes from seeing the block to installing it, its code and its details', async () => {
    const { container } = await renderHost();
    const order = [
      ...container.querySelectorAll(
        'app-showcase-preview, app-composition-cli-install, app-code-panel, app-related-components, app-showcase-pager'
      ),
    ].map(el => el.localName);

    expect(order).toEqual([
      'app-showcase-preview',
      'app-composition-cli-install',
      'app-code-panel',
      'app-related-components',
      'app-showcase-pager',
    ]);
  });

  it('labels each copy button with what it copies', async () => {
    await renderHost();

    expect(screen.getByRole('button', { name: 'Copy command' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy source' })).toBeInTheDocument();
  });

  it('explains what moves, rather than leaving the visitor to hover and guess', async () => {
    await renderHost();

    expect(screen.getByRole('heading', { name: /what moves/i })).toBeInTheDocument();
    expect(screen.getByText(en.blocks.items.hero.motion)).toBeInTheDocument();
  });

  it('links every atom back to its own component page', async () => {
    await renderHost();
    const block = blockBySlug('hero');

    for (const atom of block.atoms) {
      expect(screen.getByRole('link', { name: atom.name })).toHaveAttribute(
        'href',
        `https://voltui.dev${atom.path}`
      );
    }
  });

  it('offers the source with a copy button', async () => {
    await renderHost();

    expect(screen.getByRole('heading', { name: /block source/i })).toBeInTheDocument();
    // In view: the CLI command and the source. Folded: an install command for each Angular major.
    expect(screen.getAllByRole('button', { name: /^copy (command|source)$/i })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Install by hand' }));
    expect(screen.getAllByRole('button', { name: 'Copy' })).toHaveLength(2);
    expect(screen.getAllByText(/^pnpm add @voltui\/components/)).toHaveLength(2);
  });
});

@Component({
  imports: [BlockShowcase],
  template: `
    <app-block-showcase [block]="block" [code]="code" [files]="files">
      <p>the live block</p>
    </app-block-showcase>
  `,
})
class HostWithData {
  readonly block = blockBySlug('contact-map');
  readonly code = "import { CONTACT_MAP } from './contact-map.data';";
  readonly files = [{ name: 'contact-map.data.ts', code: 'export const CONTACT_MAP = {};' }];
}

describe('BlockShowcase with sibling files', () => {
  it('shows each file the block imports beside it, so the copy is complete', async () => {
    await render(HostWithData, { providers: [provideRouter([])] });

    expect(screen.getByRole('heading', { name: 'contact-map.data.ts' })).toBeInTheDocument();
    // CLI command, source and the data file: each copyable on its own.
    expect(screen.getAllByRole('button', { name: /^copy (command|source)$/i })).toHaveLength(3);
  });

  it('copies exactly the complete block it shows, in the package a consumer installs', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    @Component({
      imports: [BlockShowcase],
      template: `<app-block-showcase [block]="block" [code]="code" />`,
    })
    class RealBlock {
      readonly block = blockBySlug('hero');
      readonly code = toConsumerSource(heroSource);
    }
    const { fixture, container } = await render(RealBlock, { providers: [provideRouter([])] });
    const shown = fixture.debugElement.query(By.directive(CodeEditor)).componentInstance.code();

    // The source panel's own copy button (the first one belongs to the CLI command).
    await userEvent.click(
      container.querySelector('app-code-panel app-copy-button button') as HTMLElement
    );

    expect(writeText).toHaveBeenCalledWith(shown);
    expect(shown).toContain("from '@voltui/components'");
    expect(shown).not.toMatch(/from\s+['"]volt['"]/);
  });
});
