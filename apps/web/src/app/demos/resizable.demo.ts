import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltResizable, VoltResizablePanel, VoltResizableHandle } from 'volt';
import { injectAppI18n } from '@shared/i18n/i18n';

@Component({
  selector: 'app-resizable-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltResizable, VoltResizablePanel, VoltResizableHandle],
  templateUrl: './resizable.demo.html',
})
export class ResizableDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;
  readonly darkMode = signal(false);
  readonly notifications = signal(false);
}
