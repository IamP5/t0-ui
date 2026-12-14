import { Component, signal } from '@angular/core';
import { LucideFile, LucideUpload, LucideX } from '@lucide/angular';
import { formatFileSize, type FileInputReject } from '@ui-sdk/angular/file-input';
import {
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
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

const WHY: Readonly<Record<string, string>> = {
  'file-type': 'is not a photo',
  'file-too-large': 'is larger than 2 MB',
  'too-many-files': 'is one too many',
};

@Component({
  selector: 'docs-file-dropzone-limits-demo',
  imports: [
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    Field,
    FieldError,
    FieldLabel,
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
    <div t0Field class="w-full max-w-sm" [invalid]="refused().length > 0">
      <label t0FieldLabel>Photos</label>
      <div
        t0FileInput
        multiple
        accept="image/*"
        [maxFiles]="3"
        [maxSize]="2000000"
        [(value)]="files"
        (beforeValueChange)="refused.set([])"
        (reject)="refuse($event)"
      >
        <div t0FileInputDropzone>
          <div t0EmptyHeader>
            <div t0FileInputDropzoneIcon><svg lucideUpload /></div>
            <div t0EmptyTitle>Drop photos here</div>
            <div t0EmptyDescription>Up to three, 2 MB each.</div>
          </div>
          <button t0FileInputTrigger variant="outline" size="sm">Choose photos</button>
        </div>
        <ul t0FileInputList aria-label="Photos">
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
      @for (message of refused(); track message) {
        <p t0FieldError>{{ message }}</p>
      }
    </div>
  `,
})
export class FileDropzoneLimitsDemo {
  protected readonly files = signal<File[]>([]);
  protected readonly rows = presenceList(this.files, (file) => file);
  protected readonly size = formatFileSize;
  protected readonly refused = signal<string[]>([]);

  protected refuse({ value }: FileInputReject): void {
    this.refused.set(value.map(({ file, reasons }) => file.name + ' ' + reasons.map((reason) => WHY[reason] ?? 'was refused').join(' and ') + '.'));
  }
}
