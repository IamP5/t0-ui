import { Component } from '@angular/core';
import { PageFrame } from '../page-frame';

@Component({
  selector: 'docs-blocks-page',
  imports: [PageFrame],
  host: { class: 'contents' },
  template: `<docs-page-frame heading="Building Blocks for the Web" description="Clean, modern building blocks. Copy and paste them into your apps." />`,
})
export class BlocksPage {}
