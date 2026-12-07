import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VoltFileDropzone, VoltFileUpload, VoltButton } from 'volt';

@Component({
  selector: 'app-file-upload-live-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VoltFileDropzone, VoltFileUpload, VoltButton],
  templateUrl: './file-upload.demo.html',
})
export class FileUploadDemo {
  readonly fileLabel = signal('No files selected');

  setFiles(files: FileList | null) {
    this.fileLabel.set(files?.length ? `${files.length} file(s) selected` : 'No files selected');
  }
}
