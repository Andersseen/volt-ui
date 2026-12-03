import {
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  computed,
} from '@angular/core';
import { injectVoltInteractions } from '../../interactions';
import { createFileDrag } from './file-drag';
import { injectFilePicker, type VoltFileSelection } from './file-picker';

/**
 * Quartz-entry `voltFileUpload`: same selector, inputs and outputs as the ng-primitives one. A click
 * opens the native picker (a hidden input Quartz's `FileUploadDirective` validates: `accept`,
 * `multiple`, directory, rejection); with `dragDrop` the element also takes dropped files. `selected`
 * carries a real `FileList` of the accepted files, `rejected` fires when none was accepted.
 * Quartz has no maximum size or paste capture, and neither does this contract.
 */
@Directive({
  selector: '[voltFileUpload]',
  host: {
    '[attr.disabled]': 'disabled() ? "" : null',
    '[attr.aria-disabled]': 'disabled()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-dragover]': 'drag.over() ? "" : null',
    '(click)': 'onClick()',
    '(dragenter)': 'drag.enter($event)',
    '(dragover)': 'drag.overElement($event)',
    '(dragleave)': 'drag.leave($event)',
    '(drop)': 'drag.drop($event)',
  },
})
export class VoltFileUpload {
  readonly fileTypes = input<string | string[]>();
  readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly directory = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly dragDrop = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly selected = output<FileList | null>();
  readonly canceled = output<void>();
  readonly rejected = output<void>();
  readonly dragOverChange = output<boolean>();

  private readonly picker = injectFilePicker({
    fileTypes: this.fileTypes,
    multiple: this.multiple,
    directory: this.directory,
    onSelection: selection => this.report(selection),
    onCancel: () => this.canceled.emit(),
  });

  protected readonly drag = createFileDrag({
    host: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    enabled: computed(() => this.dragDrop() && !this.disabled()),
    onOverChange: over => this.dragOverChange.emit(over),
    onFiles: files => this.picker.take(files),
  });

  constructor() {
    injectVoltInteractions({
      hover: true,
      press: true,
      focusVisible: true,
      disabled: this.disabled,
    });
  }

  protected onClick(): void {
    if (!this.disabled()) this.picker.open();
  }

  private report(selection: VoltFileSelection): void {
    if (selection.acceptedCount > 0) {
      if (selection.files) this.selected.emit(selection.files);
    } else {
      this.rejected.emit();
    }
  }
}
