import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  VoltDialog,
  VoltDialogOverlay,
  VoltDialogContent,
  VoltDialogTitle,
  VoltDialogDescription,
  VoltDialogRoot,
  VoltDialogService,
  VoltFormField,
  VoltInput,
  VoltLabel,
  VoltNativeButton,
  type VoltDialogContext,
} from 'volt';

@Component({
  selector: 'app-dialog-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VoltDialog,
    VoltDialogOverlay,
    VoltDialogContent,
    VoltDialogTitle,
    VoltDialogDescription,
    VoltDialogRoot,
    VoltFormField,
    VoltInput,
    VoltLabel,
    VoltNativeButton,
    ReactiveFormsModule,
  ],
  templateUrl: './dialog.demo.html',
})
export class DialogDemo {
  private readonly dialog = inject(VoltDialogService);
  private readonly confirmTpl =
    viewChild.required<TemplateRef<VoltDialogContext<boolean>>>('confirmTpl');

  protected readonly editing = signal(false);
  protected readonly projectName = new FormControl('volt-ui', { nonNullable: true });
  protected readonly lastResult = signal('');

  protected onRenamed(result: unknown): void {
    this.lastResult.set(typeof result === 'string' ? `→ ${result}` : '');
  }

  protected async confirmDelete(): Promise<void> {
    const confirmed = await this.dialog.open<boolean>(this.confirmTpl(), { role: 'alertdialog' })
      .closed;
    this.lastResult.set(confirmed ? '✓' : '✗');
  }
}
