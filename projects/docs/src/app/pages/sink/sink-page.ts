import { Component } from '@angular/core';
import { PageFrame } from '../page-frame';

@Component({
  selector: 'docs-sink-page',
  imports: [PageFrame],
  host: { class: 'contents' },
  template: `<docs-page-frame heading="Kitchen Sink" description="Every example on one page." />`,
})
export class SinkPage {}
