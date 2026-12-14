import { Component, signal } from '@angular/core';
import { LucideFile, LucideUpload, LucideX } from '@lucide/angular';
import { formatFileSize } from '@ui-sdk/angular/file-input';
import {
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';
import {
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
} from '@/components/ui/file-dropzone/file-dropzone';
import { presenceList } from '@/lib/presence';

@Component({
  selector: 'docs-file-dropzone-demo',
  imports: [
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    FileInput,
    FileInputDropzone,
    FileInputDropzoneIcon,
    FileInputItem,
    FileInputItemRemove,
    FileInputList,
    FileInputTrigger,
    LucideFile,
    LucideUpload,
    LucideX,
  ],
  template: `
    <div t0FileInput multiple class="w-full max-w-sm" [(value)]="files">
      <div t0FileInputDropzone>
        <div t0EmptyHeader>
          <div t0FileInputDropzoneIcon><svg lucideUpload /></div>
          <div t0EmptyTitle>Drop files here</div>
          <div t0EmptyDescription>Or paste them, or choose them.</div>
        </div>
        <button t0FileInputTrigger variant="outline" size="sm">Choose files</button>
      </div>
      <ul t0FileInputList aria-label="Files">
        @for (row of rows(); track row.item) {
          <li t0FileInputItem [file]="row.item" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
            <div t0AttachmentMedia><svg lucideFile /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ row.item.name }}</span>
              <span t0AttachmentDescription>{{ size(row.item.size) }}</span>
            </div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove><svg lucideX /></button>
            </div>
          </li>
        }
      </ul>
    </div>
  `,
})
export class FileDropzoneDemo {
  protected readonly files = signal<File[]>([new File(['Quarterly numbers'], 'report.pdf', { type: 'application/pdf' })]);
  protected readonly rows = presenceList(this.files, (file) => file);
  protected readonly size = formatFileSize;
}
