import {
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  signal,
  type TemplateRef,
} from '@angular/core';
import {
  focusTrigger,
  type VoltDialogContext,
  type VoltDialogRef,
  VoltDialogService,
} from './dialog-service';

/*
 * Quartz-entry `[voltDialog]` trigger: a click opens the template as a dialog (focus returns to the
 * trigger when it closes); `aria-expanded` follows it and `closed` emits its result.
 */
@Directive({
  selector: '[voltDialog]',
  host: {
    '[attr.aria-expanded]': "open() ? 'true' : 'false'",
    '(click)': 'show()',
  },
})
export class VoltDialog {
  private readonly dialogs = inject(VoltDialogService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly voltDialog = input<TemplateRef<VoltDialogContext> | undefined>(undefined);
  readonly closeOnEscape = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly closed = output<unknown>();

  protected readonly open = signal(false);
  private ref: VoltDialogRef | null = null;

  protected show(): void {
    const template = this.voltDialog();
    if (!template || this.ref) return;
    focusTrigger(this.host.nativeElement);
    const ref = this.dialogs.open(template, { closeOnEscape: this.closeOnEscape() });
    this.ref = ref;
    this.open.set(true);
    void ref.closed.then(result => {
      this.ref = null;
      this.open.set(false);
      this.closed.emit(result);
    });
  }
}
