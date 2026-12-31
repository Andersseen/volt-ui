/**
 * How each documentation block that is not a whole module is checked (scripts/check-examples.mjs).
 * A block is identified by a line it contains, not by its position, so inserting a block cannot
 * shift a host onto the wrong code. Every `ts` / `html` block of the guides must be a complete
 * module, have a host here, or be listed as illustrative — an unclassified block fails the check.
 *
 * A host gives a fragment exactly what the surrounding text says it has: real imports and real,
 * typed members. No schema and no `any`.
 */
export const FRAGMENT_HOSTS = [
  {
    match: '<volt-virtual-options [items]="cities"',
    mode: 'package',
    host: code => `import { Component } from '@angular/core';
import { VoltSelect, VoltSelectContent, VoltSelectItem, VoltVirtualOptions } from '@voltui/components';

@Component({
  selector: 'guide-long-list',
  imports: [VoltSelect, VoltSelectContent, VoltSelectItem, VoltVirtualOptions],
  template: \`
${code}
\`,
})
export class LongList {
  readonly cities = [{ name: 'Kyiv' }];
  readonly cityName = (city: unknown) => (city as { name: string } | null)?.name ?? '';
}
`,
  },
  {
    match: 'export const buttonVariants = cva',
    mode: 'copy',
    host: code => `import { cva } from 'class-variance-authority';\n\n${code}`,
  },
  {
    match: 'cn(buttonVariants({ variant: this.variant()',
    mode: 'copy',
    host: code => `import { computed, Directive, input } from '@angular/core';
import { buttonVariants, type ButtonVariants } from '../ui/button';
import { cn } from '../ui/utils';

@Directive({ selector: '[guideHost]' })
export class CopiedButton {
  readonly variant = input<ButtonVariants['variant']>('solid');
  readonly size = input<ButtonVariants['size']>('md');
  readonly class = input('');

${code}
}`,
  },
  {
    match: "import { UiButton } from './ui/button';",
    mode: 'copy',
    host: code => code.replace(/'\.\/ui\//g, "'../ui/"),
  },
  {
    match: '<button [uiDialog]="dialogTpl">Open Dialog</button>',
    mode: 'copy',
    host: code => `import { Component } from '@angular/core';
import { UiButton } from '../ui/button';
import {
  UiDialog,
  UiDialogContent,
  UiDialogDescription,
  UiDialogOverlay,
  UiDialogTitle,
} from '../ui/dialog';

@Component({
  selector: 'guide-host',
  imports: [UiButton, UiDialog, UiDialogContent, UiDialogDescription, UiDialogOverlay, UiDialogTitle],
  template: \`${code}\`,
})
export class GuideHost {}`,
  },
  {
    match: '<ui-button class="w-full">Continue</ui-button>',
    mode: 'copy',
    host: code => `import { Component } from '@angular/core';
import { UiButton } from '../ui/button';

@Component({
  selector: 'guide-host',
  imports: [UiButton],
  template: \`${code}\`,
})
export class GuideHost {}`,
  },
  {
    match: '<ui-input [(value)]="name" />',
    mode: 'copy',
    host: code => `import { Component, signal } from '@angular/core';
import { UiButton } from '../ui/button';
import { UiFormField, UiLabel } from '../ui/form-field';
import { UiInput } from '../ui/input';

@Component({
  selector: 'guide-settings',
  imports: [UiFormField, UiLabel, UiInput, UiButton],
  template: \`
${code}
\`,
})
export class GuideSettings {
  readonly name = signal('');
  save(): void {}
}
`,
  },
];

/** Blocks that show where something goes, not code that runs. */
export const ILLUSTRATIVE = ['paste the output of voltThemeInitScript() here'];
