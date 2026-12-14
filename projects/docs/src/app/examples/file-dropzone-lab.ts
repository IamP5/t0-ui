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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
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
  selector: 'docs-file-dropzone-lab',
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
    FieldDescription,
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
    <div class="flex w-full max-w-md flex-col gap-6">
      <div t0FileInput multiple [(value)]="files">
        <div t0FileInputDropzone>
          <div t0EmptyHeader>
            <div t0FileInputDropzoneIcon><svg lucideUpload /></div>
            <div t0EmptyTitle>Drop files</div>
            <div t0EmptyDescription>Many files, bound.</div>
          </div>
          <button t0FileInputTrigger variant="outline" size="sm">Choose lab files</button>
        </div>
        <ul t0FileInputList aria-label="Lab files">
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

      <div t0FileInput multiple [value]="names">
        <ul t0FileInputList aria-label="Every state">
          <li t0FileInputItem [file]="names[0]!" state="idle" size="default">
            <div t0AttachmentMedia><svg lucideFile /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ names[0]!.name }}</span>
              <span t0AttachmentDescription>idle, default</span>
            </div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove><svg lucideX /></button>
            </div>
          </li>
          <li t0FileInputItem [file]="names[1]!" state="uploading" size="sm">
            <div t0AttachmentMedia><svg lucideFile /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ names[1]!.name }}</span>
              <span t0AttachmentDescription>uploading, sm</span>
            </div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove><svg lucideX /></button>
            </div>
          </li>
          <li t0FileInputItem [file]="names[2]!" state="processing" size="xs">
            <div t0AttachmentMedia><svg lucideFile /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ names[2]!.name }}</span>
              <span t0AttachmentDescription>processing, xs</span>
            </div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove><svg lucideX /></button>
            </div>
          </li>
          <li t0FileInputItem [file]="names[3]!" state="error" size="default">
            <div t0AttachmentMedia><svg lucideFile /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ names[3]!.name }}</span>
              <span t0AttachmentDescription>error, default</span>
            </div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove><svg lucideX /></button>
            </div>
          </li>
          <li t0FileInputItem [file]="names[4]!" state="done" size="sm">
            <div t0AttachmentMedia><svg lucideFile /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ names[4]!.name }}</span>
              <span t0AttachmentDescription>done, sm</span>
            </div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove><svg lucideX /></button>
            </div>
          </li>
        </ul>
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Proof of address</label>
        <div t0FileInput required name="proof">
          <div t0FileInputDropzone>
            <div t0EmptyDescription>Drop one file</div>
            <button t0FileInputTrigger variant="outline">Choose proof</button>
          </div>
        </div>
        <p t0FieldDescription>A bill of the last three months.</p>
        <p t0FieldError>Add a file.</p>
      </div>

      <div t0FileInput disabled [value]="[names[0]!]">
        <div t0FileInputDropzone><button t0FileInputTrigger variant="secondary">Choose nothing</button></div>
        <ul t0FileInputList aria-label="Disabled files">
          <li t0FileInputItem [file]="names[0]!">
            <div t0AttachmentContent><span t0AttachmentTitle>Locked</span></div>
            <div t0AttachmentActions>
              <button t0FileInputItemRemove aria-label="Remove locked file"><svg lucideX /></button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  `,
})
export class FileDropzoneLab {
  protected readonly files = signal<File[]>([new File(['one'], 'one.txt'), new File(['two'], 'two.txt')]);
  protected readonly rows = presenceList(this.files, (file) => file);
  protected readonly size = formatFileSize;
  protected readonly names = ['draft.txt', 'movie.mp4', 'photo.png', 'broken.zip', 'ready.pdf'].map((name) => new File(['text'], name));
}
