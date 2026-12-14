import { Component, signal } from '@angular/core';
import { LucideFile, LucidePaperclip, LucideX } from '@lucide/angular';
import { formatFileSize } from '@ui-sdk/angular/file-input';
import {
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import {
  FileInput,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
} from '@/components/ui/file-dropzone/file-dropzone';
import { presenceList } from '@/lib/presence';

@Component({
  selector: 'docs-file-dropzone-button-demo',
  imports: [
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    FileInput,
    FileInputItem,
    FileInputItemRemove,
    FileInputList,
    FileInputTrigger,
    LucideFile,
    LucidePaperclip,
    LucideX,
  ],
  template: `
    <div t0FileInput class="w-full max-w-sm" accept=".pdf" [(value)]="files">
      <button t0FileInputTrigger variant="outline" class="self-start">
        <svg lucidePaperclip data-icon="inline-start" />
        Attach a PDF
      </button>
      <ul t0FileInputList aria-label="Attached file">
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
export class FileDropzoneButtonDemo {
  protected readonly files = signal<File[]>([new File(['Terms'], 'terms.pdf', { type: 'application/pdf' })]);
  protected readonly rows = presenceList(this.files, (file) => file);
  protected readonly size = formatFileSize;
}
