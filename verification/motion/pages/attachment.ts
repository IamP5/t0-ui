import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentProgress,
  AttachmentTitle,
  type AttachmentSize,
} from '@/components/ui/attachment/attachment';
import { AttachmentUploadDemo } from '../../../projects/docs/src/app/examples/attachment/upload-demo';

@Component({
  selector: 'app-root',
  imports: [Attachment, AttachmentContent, AttachmentDescription, AttachmentProgress, AttachmentTitle, AttachmentUploadDemo],
  template: `
    <div class="w-96 p-10">
      <div id="file" t0Attachment state="uploading" class="w-full" [size]="size()">
        <div t0AttachmentContent>
          <span t0AttachmentTitle>report.pdf</span>
          @if (value() < 100) {
            <div id="progress" t0AttachmentProgress aria-label="Upload of report.pdf" [value]="value()"></div>
          } @else {
            <span t0AttachmentDescription>PDF</span>
          }
        </div>
      </div>
      <docs-attachment-upload-demo id="demo" />
    </div>
  `,
})
export class App {
  readonly value = signal(20);
  readonly size = signal<AttachmentSize>('default');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
