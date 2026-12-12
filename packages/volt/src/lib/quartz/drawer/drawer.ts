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
} from '../dialog/dialog-service';

/*
 * Quartz-entry `[voltDrawer]` trigger: a click opens the template as a drawer through Quartz's
 * `DrawerService` (a modal dialog anchored to an edge: focus trap, focus restoration, inert page,
 * scroll lock). Focus returns to the trigger when it closes; `aria-expanded` follows it and
 * `closed` emits the close result. The side is the content's (`voltDrawerContent side`).
 */
@Directive({
  selector: '[voltDrawer]',
  host: {
    '[attr.aria-expanded]': "open() ? 'true' : 'false'",
    '(click)': 'show()',
  },
})
export class VoltDrawer {
  private readonly dialogs = inject(VoltDialogService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly voltDrawer = input<TemplateRef<VoltDialogContext> | undefined>(undefined);
  readonly closeOnEscape = input<boolean, unknown>(true, { transform: booleanAttribute });
  readonly closed = output<unknown>();

  protected readonly open = signal(false);
  private ref: VoltDialogRef | null = null;

  protected show(): void {
    const template = this.voltDrawer();
    if (!template || this.ref) return;
    focusTrigger(this.host.nativeElement);
    const ref = this.dialogs.open(template, { closeOnEscape: this.closeOnEscape() }, 'drawer');
    this.ref = ref;
    this.open.set(true);
    void ref.closed.then(result => {
      this.ref = null;
      this.open.set(false);
      this.closed.emit(result);
    });
  }
}
