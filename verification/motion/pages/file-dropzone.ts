import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LucideUpload, LucideX } from '@lucide/angular';
import { AttachmentActions, AttachmentContent, AttachmentTitle } from '@/components/ui/attachment/attachment';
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

const file = (name: string, type = 'text/plain') => new File(['text'], name, { type });

@Component({
  selector: 'app-root',
  imports: [
    AttachmentActions,
    AttachmentContent,
    AttachmentTitle,
    FileInput,
    FileInputDropzone,
    FileInputDropzoneIcon,
    FileInputItem,
    FileInputItemRemove,
    FileInputList,
    FileInputTrigger,
    LucideUpload,
    LucideX,
  ],
  template: `
    <div class="p-10">
      <div t0FileInput id="field" class="w-80" multiple accept="text/plain" [(value)]="files">
        <div t0FileInputDropzone id="zone">
          <div t0FileInputDropzoneIcon id="icon"><svg lucideUpload /></div>
          <button t0FileInputTrigger id="trigger" variant="outline" size="sm">Choose files</button>
        </div>
        <ul t0FileInputList id="list" aria-label="Files">
          @for (row of rows(); track row.item) {
            <li
              t0FileInputItem
              [id]="row.item.name"
              [file]="row.item"
              [present]="row.present"
              [presenceEnter]="row.added"
              (exited)="row.done()"
            >
              <div t0AttachmentContent><span t0AttachmentTitle>{{ row.item.name }}</span></div>
              <div t0AttachmentActions>
                <button t0FileInputItemRemove [id]="'remove-' + row.item.name"><svg lucideX /></button>
              </div>
            </li>
          }
        </ul>
      </div>
      <p id="below">Below</p>
    </div>
  `,
})
export class App {
  readonly files = signal<File[]>([file('a'), file('b'), file('c')]);
  readonly rows = presenceList(this.files, (one) => one);

  add(...names: string[]): void {
    this.files.update((files) => [...files, ...names.map((name) => file(name))]);
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
