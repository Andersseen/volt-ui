import { By } from '@angular/platform-browser';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CodeEditor } from '@shared/components/code-editor';
import { ThemeStudioStore } from '../../services/theme-studio-store';
import { ThemeStudioOutput } from './theme-studio-output';

/**
 * The editor is a lazily loaded web component that never boots under jsdom, so the exported text
 * is read from the `code` input the panel gives it: the same string the copy and download buttons use.
 */
async function renderOutput() {
  const result = await render(ThemeStudioOutput, { providers: [ThemeStudioStore] });
  const user = userEvent.setup();
  await user.click(screen.getByRole('tab', { name: 'TypeScript' }));
  const exported = () =>
    result.fixture.debugElement
      .queryAll(By.directive(CodeEditor))
      .map(editor => (editor.componentInstance as CodeEditor).code())
      .find(code => code.includes('CustomColor')) ?? '';
  return { ...result, user, exported };
}

describe('Theme Studio export, by distribution', () => {
  it('exports the package names by default', async () => {
    const { exported } = await renderOutput();
    expect(exported()).toContain(
      "import { provideVoltTheme, voltCustomColor, voltThemeInitScript } from '@voltui/components';"
    );
    expect(exported()).toContain('import it after @voltui/components/themes.css');
  });

  it('exports what a CLI copy uses when the visitor chooses the copy', async () => {
    const { user, exported, fixture } = await renderOutput();
    await user.click(screen.getByRole('radio', { name: 'CLI copy' }));
    await fixture.whenStable();

    const code = exported();
    expect(code).not.toContain("from '@voltui/components'");
    expect(code).toMatch(/import \{[^}]*uiCustomColor[^}]*\} from '\.\/ui\/theme';/);
    expect(code).toContain("uiCustomColor('custom-theme')");
    expect(code).toContain('volt theme add');
    expect(screen.getByRole('radio', { name: 'CLI copy' })).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByRole('radio', { name: 'npm package' }));
    await fixture.whenStable();
    expect(exported()).toContain("from '@voltui/components';");
  });
});
