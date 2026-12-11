import { Component, model } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { VoltCombobox } from './combobox';

@Component({
  selector: 'app-combobox-test-wrapper',
  imports: [VoltCombobox],
  template: `
    <volt-combobox [(value)]="value" [items]="frameworks" placeholder="Select framework">
      <ng-template let-item>{{ item }}</ng-template>
    </volt-combobox>
  `,
})
class ComboboxTestWrapper {
  readonly value = model<string | undefined>(undefined);
  readonly frameworks = ['Angular', 'React', 'Vue', 'Svelte'];
}

@Component({
  imports: [ReactiveFormsModule, VoltCombobox],
  template: `<volt-combobox [formControl]="control" [items]="frameworks" label="Framework" />`,
})
class ComboboxFormsWrapper {
  readonly control = new FormControl<string | null>('Angular');
  readonly frameworks = ['Angular', 'React', 'Vue', 'Svelte'];
}

interface FrameworkOption {
  id: string;
  label: string;
}

@Component({
  imports: [VoltCombobox],
  template: `
    <volt-combobox
      [(value)]="value"
      [items]="frameworks"
      [multiple]="true"
      [itemLabel]="itemLabel"
    />
  `,
})
class ComboboxMultipleObjectWrapper {
  readonly value = model<FrameworkOption[]>([
    { id: 'angular', label: 'Angular' },
    { id: 'vue', label: 'Vue' },
  ]);
  readonly frameworks: FrameworkOption[] = [
    { id: 'angular', label: 'Angular' },
    { id: 'react', label: 'React' },
    { id: 'vue', label: 'Vue' },
  ];
  readonly itemLabel = (item: unknown) => (item as FrameworkOption).label;
}

@Component({
  imports: [VoltCombobox],
  template: `
    <volt-combobox [items]="frameworks" label="Framework" />
    <button type="button">After</button>
  `,
})
class ComboboxThenButton {
  readonly frameworks = ['Angular', 'React', 'Vue', 'Svelte'];
}

describe('VoltCombobox', () => {
  // Plan 21: focus opens the list asynchronously. Tabbing on before it had opened left it open
  // (and aria-expanded="true") beside a focused control elsewhere, so the next Escape closed the
  // stray list instead of the dialog around it. Found by e2e/contracts/two-engine-drawer-reflow.
  it('does not open its list after focus has already moved on', async () => {
    await render(ComboboxThenButton);
    const input = screen.getByRole('combobox', { name: 'Framework' });
    const after = screen.getByRole('button', { name: 'After' });

    input.focus();
    after.focus();
    await new Promise(resolve => setTimeout(resolve, 50));

    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(after).toHaveFocus();
  });

  it('should render the input with the placeholder', async () => {
    await render(ComboboxTestWrapper);

    expect(screen.getByRole('combobox')).toHaveAttribute('placeholder', 'Select framework');
  });

  it('should display the selected value in the input', async () => {
    await render(ComboboxTestWrapper, {
      componentInputs: { value: 'Angular' },
    });

    expect(screen.getByRole('combobox')).toHaveValue('Angular');
  });

  it('should display labels for multiple object values', async () => {
    await render(ComboboxMultipleObjectWrapper);

    expect(screen.getByRole('combobox')).toHaveValue('Angular, Vue');
  });

  it('should open the dropdown and render all options on focus', async () => {
    await render(ComboboxTestWrapper);

    const input = screen.getByRole('combobox');
    await userEvent.click(input);

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  it('should filter options when typing', async () => {
    await render(ComboboxTestWrapper);

    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'Re');

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('React');
  });

  it('should select an option and update the value', async () => {
    const { fixture } = await render(ComboboxTestWrapper);

    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

    expect(fixture.componentInstance.value()).toBe('Vue');
    expect(input).toHaveValue('Vue');
  });

  it('should clear the input when the value is reset', async () => {
    const { fixture } = await render(ComboboxTestWrapper, {
      componentInputs: { value: 'React' },
    });

    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('React');

    fixture.componentInstance.value.set(undefined);
    fixture.detectChanges();

    expect(input).toHaveValue('');
  });

  it('supports the Reactive Forms value, touched and disabled contracts', async () => {
    const { fixture } = await render(ComboboxFormsWrapper);
    const input = screen.getByRole('combobox', { name: 'Framework' });

    expect(input).toHaveValue('Angular');
    fixture.componentInstance.control.setValue('Svelte');
    await fixture.whenStable();
    expect(input).toHaveValue('Svelte');

    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, 'Vue');
    await userEvent.click(screen.getByRole('option', { name: 'Vue' }));
    expect(fixture.componentInstance.control.value).toBe('Vue');

    await userEvent.tab();
    expect(fixture.componentInstance.control.touched).toBe(true);

    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(input).toBeDisabled();
  });
});
