import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  createComponent,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  isDevMode,
  output,
  type Signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FileUploadDirective } from '@quartz-headless/primitives';

/** What one pick or drop produced, after Quartz applied `accept`, `multiple` and the rejection rules. */
export interface VoltFileSelection {
  /** The accepted files as a `FileList`, or `null` when the browser cannot build one. */
  readonly files: FileList | null;
  readonly acceptedCount: number;
  readonly rejectedCount: number;
}

/**
 * Quartz's `FileUploadDirective` lives on an `<input type="file">`. Volt's `voltFileUpload` sits on
 * any element (usually a button) and its dropzone owns no input, so both borrow this one: a hidden,
 * detached input that Quartz validates and that the native picker opens. Never rendered in the page.
 */
@Component({
  selector: 'volt-quartz-file-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FileUploadDirective],
  template: `<input
    #field
    type="file"
    qzFileUpload
    tabindex="-1"
    aria-hidden="true"
    [accept]="accept()"
    [directory]="directory()"
    [multiple]="multiple()"
    (filesChange)="pending = $event"
    (rejected)="finish($event)"
    (cancelled)="cancelled.emit()"
  />`,
})
export class VoltQuartzFilePicker {
  readonly accept = input('');
  readonly directory = input(false);
  readonly multiple = input(false);
  readonly selection = output<VoltFileSelection>();
  readonly cancelled = output<void>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly upload = viewChild.required(FileUploadDirective);

  /** Quartz emits `filesChange` and then `rejected` for every pick or drop. */
  protected pending: readonly File[] = [];

  open(): void {
    this.field().nativeElement.click();
  }

  take(files: readonly File[]): void {
    this.upload().acceptDroppedFiles(files);
  }

  protected finish(rejected: readonly unknown[]): void {
    const input = this.field().nativeElement;
    const accepted = this.pending;
    const native = input.files;
    this.pending = [];
    if (accepted.length || rejected.length) {
      this.selection.emit({
        files: accepted.length ? toFileList(accepted, native) : null,
        acceptedCount: accepted.length,
        rejectedCount: rejected.length,
      });
    }
    // The same file picked twice in a row must still raise `change`.
    input.value = '';
  }
}

/**
 * A real `FileList` for the accepted files. An array is never cast: a `DataTransfer` builds the
 * list (every supported browser), and the input's own list stands in only when it holds exactly the
 * accepted files. `null` when neither is possible, so the caller can say so instead of lying.
 */
export function toFileList(accepted: readonly File[], native: FileList | null): FileList | null {
  if (typeof DataTransfer === 'function') {
    try {
      const transfer = new DataTransfer();
      for (const file of accepted) transfer.items.add(file);
      return transfer.files;
    } catch {
      // fall through to the native list
    }
  }
  if (native && native.length === accepted.length && accepted.every((f, i) => native[i] === f)) {
    return native;
  }
  if (isDevMode()) {
    console.warn('[volt] This browser cannot build a FileList; the selection was not reported.');
  }
  return null;
}

export interface VoltFilePickerOptions {
  readonly fileTypes: Signal<string | string[] | undefined>;
  readonly multiple: Signal<boolean>;
  readonly directory: Signal<boolean>;
  readonly onSelection: (selection: VoltFileSelection) => void;
  readonly onCancel?: () => void;
}

export interface VoltFilePicker {
  open(): void;
  take(files: readonly File[]): void;
}

/**
 * The hidden input behind one `voltFileUpload` or `volt-file-dropzone`, created on first use (the
 * server never builds it) and destroyed with its owner. Call from an injection context.
 */
export function injectFilePicker(options: VoltFilePickerOptions): VoltFilePicker {
  const environmentInjector = inject(EnvironmentInjector);
  const appRef = inject(ApplicationRef);
  const document = inject(DOCUMENT);
  let ref: ReturnType<typeof createComponent<VoltQuartzFilePicker>> | null = null;

  inject(DestroyRef).onDestroy(() => ref?.destroy());

  const ready = (): VoltQuartzFilePicker => {
    if (!ref) {
      ref = createComponent(VoltQuartzFilePicker, {
        environmentInjector,
        hostElement: document.createElement('volt-quartz-file-picker'),
      });
      appRef.attachView(ref.hostView);
      ref.instance.selection.subscribe(options.onSelection);
      ref.instance.cancelled.subscribe(() => options.onCancel?.());
    }
    const types = options.fileTypes();
    ref.setInput('accept', Array.isArray(types) ? types.join(',') : (types ?? ''));
    ref.setInput('directory', options.directory());
    ref.setInput('multiple', options.multiple());
    ref.changeDetectorRef.detectChanges();
    return ref.instance;
  };

  return {
    open: () => ready().open(),
    take: files => ready().take(files),
  };
}
