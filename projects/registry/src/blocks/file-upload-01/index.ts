import { Component } from '@angular/core';
import { FileUpload } from './components/file-upload';

@Component({
  selector: 't0-file-upload-01',
  imports: [FileUpload],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-4 md:p-10' },
  template: `<t0-file-upload class="w-full max-w-md" />`,
})
export class FileUpload01 {}
