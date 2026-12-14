import { Component } from '@angular/core';
import { LucideFile } from '@lucide/angular';
import {
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  type AttachmentState,
} from '@/components/ui/attachment/attachment';
import { FileInput, FileInputItem, FileInputList } from '@/components/ui/file-dropzone/file-dropzone';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-file-dropzone-upload-demo',
  imports: [
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    FileInput,
    FileInputItem,
    FileInputList,
    LucideFile,
    Spinner,
  ],
  template: `
    <div t0FileInput multiple class="w-full max-w-sm" [value]="files">
      <ul t0FileInputList aria-label="Uploads">
        @for (upload of uploads; track upload.file) {
          <li t0FileInputItem [file]="upload.file" [state]="upload.state" size="sm">
            <div t0AttachmentMedia>
              @if (upload.state === 'uploading') {
                <svg t0Spinner />
              } @else {
                <svg lucideFile />
              }
            </div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ upload.file.name }}</span>
              <span t0AttachmentDescription>{{ upload.text }}</span>
            </div>
          </li>
        }
      </ul>
    </div>
  `,
})
export class FileDropzoneUploadDemo {
  protected readonly uploads: readonly { file: File; state: AttachmentState; text: string }[] = [
    { file: new File(['a'], 'contract.pdf'), state: 'done', text: 'Uploaded' },
    { file: new File(['b'], 'interview.mp4'), state: 'uploading', text: 'Uploading, 64%' },
    { file: new File(['c'], 'backup.zip'), state: 'error', text: 'Upload failed' },
  ];
  protected readonly files = this.uploads.map(({ file }) => file);
}
