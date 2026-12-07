import { Component, input } from '@angular/core';
import { PageFrame } from '../page-frame';

@Component({
  selector: 'docs-charts-page',
  imports: [PageFrame],
  host: { class: 'contents' },
  template: `<docs-page-frame heading="Beautiful Charts &amp; Graphs" [description]="'The ' + type() + ' charts. Copy and paste them into your apps.'" />`,
})
export class ChartsPage {
  /** The `:type` route parameter. */
  readonly type = input.required<string>();
}
