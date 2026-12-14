import { Component } from '@angular/core';
import { LucideUpload } from '@lucide/angular';
import { EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';
import {
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputTrigger,
} from '@/components/ui/file-dropzone/file-dropzone';

@Component({
  selector: 'docs-file-dropzone-disabled-demo',
  imports: [
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    FileInput,
    FileInputDropzone,
    FileInputDropzoneIcon,
    FileInputTrigger,
    LucideUpload,
  ],
  template: `
    <div t0FileInput disabled class="w-full max-w-sm">
      <div t0FileInputDropzone>
        <div t0EmptyHeader>
          <div t0FileInputDropzoneIcon><svg lucideUpload /></div>
          <div t0EmptyTitle>Uploads are closed</div>
          <div t0EmptyDescription>They open again on Monday.</div>
        </div>
        <button t0FileInputTrigger variant="outline" size="sm">Choose files</button>
      </div>
    </div>
  `,
})
export class FileDropzoneDisabledDemo {}
