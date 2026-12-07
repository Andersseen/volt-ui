import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltButton, VoltNativeButton, VoltSpinner } from 'volt';
import { LmnArrowRightIcon, LmnChevronRightIcon, LmnMailIcon } from 'lumen-icons';
import { injectAppI18n } from '@shared/i18n/i18n';

@Component({
  selector: 'app-button-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    VoltButton,
    VoltNativeButton,
    VoltSpinner,
    LmnChevronRightIcon,
    LmnMailIcon,
    LmnArrowRightIcon,
  ],
  templateUrl: './button.demo.html',
})
export class ButtonDemo {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  protected readonly saving = signal(false);

  protected save(): void {
    this.saving.set(true);
    setTimeout(() => this.saving.set(false), 1500);
  }
}
