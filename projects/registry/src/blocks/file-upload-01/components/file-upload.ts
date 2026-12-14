import { Component, computed, signal } from '@angular/core';
import { LucideFileText, LucideRotateCw, LucideUpload, LucideX } from '@lucide/angular';
import { formatFileSize, type FileInputReject } from '@ui-sdk/angular/file-input';
import {
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';
import { Field, FieldError } from '@/components/ui/field/field';
import {
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
} from '@/components/ui/file-dropzone/file-dropzone';
import { AutoSize } from '@/lib/auto-size';
import { presenceList } from '@/lib/presence';
import { simulateUploads } from './uploads';

const MAX_SIZE = 25_000_000;
const WHY: Readonly<Record<string, string>> = { 'file-too-large': 'is larger than 25 MB' };

@Component({
  selector: 't0-file-upload',
  imports: [
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentProgress,
    AttachmentTitle,
    AutoSize,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    Field,
    FieldError,
    FileInput,
    FileInputDropzone,
    FileInputDropzoneIcon,
    FileInputItem,
    FileInputItemRemove,
    FileInputList,
    FileInputTrigger,
    LucideFileText,
    LucideRotateCw,
    LucideUpload,
    LucideX,
  ],
  host: { class: 'block' },
  template: `
    <div t0Card>
      <div t0CardHeader>
        <h2 t0CardTitle id="file-upload-title">Upload files</h2>
        <p t0CardDescription role="status" class="tabular-nums">{{ done() }} of {{ files().length }} uploaded</p>
      </div>
      <div t0CardContent>
        <div t0Field [invalid]="refused().length > 0">
          <div
            t0FileInput
            multiple
            aria-labelledby="file-upload-title"
            [maxSize]="maxSize"
            [value]="files()"
            (valueChange)="setFiles($event)"
            (beforeValueChange)="refused.set([])"
            (reject)="refuse($event)"
          >
            <div t0FileInputDropzone>
              <div t0EmptyHeader>
                <div t0FileInputDropzoneIcon><svg lucideUpload /></div>
                <div t0EmptyTitle>Drop files here</div>
                <div t0EmptyDescription>Or paste them, or choose them. Up to 25 MB each.</div>
              </div>
              <button t0FileInputTrigger variant="outline" size="sm">Choose files</button>
            </div>
            <!-- A message opens its own height, with the space above it, and the uploads go down with it. -->
            <div t0AutoSize class="motion-morph -mt-2 flow-root overflow-clip">
              <div class="flex flex-col gap-2">
                @for (message of refused(); track message) {
                  <p t0FieldError class="first:pt-2">{{ message }}</p>
                }
              </div>
            </div>
            <ul t0FileInputList aria-label="Uploads">
              @for (row of rows(); track row.item.file) {
                <li
                  t0FileInputItem
                  [file]="row.item.file"
                  [state]="row.item.state"
                  [present]="row.present"
                  [presenceEnter]="row.added"
                  (exited)="row.done()"
                >
                  <div t0AttachmentMedia><svg lucideFileText /></div>
                  <div t0AttachmentContent>
                    <span t0AttachmentTitle>{{ row.item.file.name }}</span>
                    @switch (row.item.state) {
                      @case ('uploading') {
                        <div t0AttachmentProgress [value]="row.item.progress" [attr.aria-label]="'Upload of ' + row.item.file.name"></div>
                      }
                      @case ('done') {
                        <span t0AttachmentDescription>{{ size(row.item.file.size) }}</span>
                      }
                      @case ('error') {
                        <span t0AttachmentDescription>The connection was lost</span>
                      }
                    }
                  </div>
                  <div t0AttachmentActions>
                    @if (row.item.state === 'error') {
                      <button t0AttachmentAction [attr.aria-label]="'Retry ' + row.item.file.name" (click)="retry($event, row.item.file)">
                        <svg lucideRotateCw />
                      </button>
                    }
                    <button t0FileInputItemRemove><svg lucideX /></button>
                  </div>
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class FileUpload {
  readonly #uploads = simulateUploads([
    { file: new File(['x'.repeat(184_000)], 'Contract.pdf'), state: 'done', progress: 100 },
    { file: new File(['x'.repeat(92_000)], 'Floor plan.pdf'), state: 'uploading', progress: 40 },
    { file: new File(['x'.repeat(61_000)], 'Inventory.csv'), state: 'error', progress: 0 },
  ]);

  protected readonly files = this.#uploads.files;
  protected readonly setFiles = this.#uploads.setFiles;
  protected readonly rows = presenceList(this.#uploads.uploads, ({ file }) => file);
  protected readonly done = computed(() => this.#uploads.uploads().filter(({ state }) => state === 'done').length);
  protected readonly size = formatFileSize;
  protected readonly maxSize = MAX_SIZE;
  /** What the zone did not take, and why. */
  protected readonly refused = signal<string[]>([]);

  // The button goes away, so focus goes to its row first.
  protected retry(event: Event, file: File): void {
    (event.currentTarget as HTMLElement).closest('li')?.focus();
    this.#uploads.retry(file);
  }

  protected refuse({ value }: FileInputReject): void {
    this.refused.set(value.map(({ file, reasons }) => file.name + ' ' + reasons.map((reason) => WHY[reason] ?? 'was refused').join(' and ') + '.'));
  }
}
