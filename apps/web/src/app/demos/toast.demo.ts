import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VoltNativeButton, VoltToastService } from 'volt';

@Component({
  selector: 'app-toast-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltNativeButton],
  templateUrl: './toast.demo.html',
})
export class ToastDemo {
  private readonly toast = inject(VoltToastService);

  protected save(): void {
    this.toast.show({ title: 'Changes saved', description: 'Your workspace has been updated.' });
  }

  protected copy(): void {
    this.toast.success('Copied to clipboard');
  }

  protected warn(): void {
    this.toast.warning('Connection needs attention', {
      description: 'Reconnect your Cloudflare account.',
    });
  }

  protected info(): void {
    this.toast.info('New version available');
  }

  protected fail(): void {
    this.toast.error('Could not save', { description: 'Check your connection and try again.' });
  }
}
