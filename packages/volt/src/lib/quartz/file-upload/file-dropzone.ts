import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { injectVoltInteractions } from '../../interactions';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { createFileDrag } from './file-drag';
import { injectFilePicker, type VoltFileSelection } from './file-picker';

/**
 * Quartz-entry `volt-file-dropzone`: a region that takes dropped files, same inputs and outputs as
 * the ng-primitives one. Quartz's `FileDropzoneDirective` needs a projected `<input type="file">`
 * (it is a wrapper around one), which Volt's dropzone does not have, so the drop is validated by
 * `FileUploadDirective` on a hidden input instead (`accept`, `multiple`, rejection).
 */
@Component({
  selector: 'volt-file-dropzone',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-dragover]': 'drag.over() ? "" : null',
    '(dragenter)': 'drag.enter($event)',
    '(dragover)': 'drag.overElement($event)',
    '(dragleave)': 'drag.leave($event)',
    '(drop)': 'drag.drop($event)',
  },
  template: `<ng-content />`,
})
export class VoltFileDropzone {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-input bg-background p-card text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground data-[dragover]:border-primary data-[dragover]:bg-primary/5 cursor-pointer',
      this.class()
    )
  );

  readonly fileTypes = input<string | string[]>();
  readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly directory = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly selected = output<FileList | null>();
  readonly rejected = output<void>();
  readonly dragOverChange = output<boolean>();

  private readonly picker = injectFilePicker({
    fileTypes: this.fileTypes,
    multiple: this.multiple,
    directory: this.directory,
    onSelection: selection => this.report(selection),
  });

  protected readonly drag = createFileDrag({
    host: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    enabled: () => !this.disabled(),
    onOverChange: over => this.dragOverChange.emit(over),
    onFiles: files => this.picker.take(files),
  });

  constructor() {
    injectVoltInteractions({ hover: true, disabled: this.disabled });
  }

  private report(selection: VoltFileSelection): void {
    if (selection.acceptedCount > 0) {
      if (selection.files) this.selected.emit(selection.files);
    } else {
      this.rejected.emit();
    }
  }
}
