import { Component, input } from '@angular/core';
import { PageFrame } from '../page-frame';

@Component({
  selector: 'docs-examples-page',
  imports: [PageFrame],
  host: { class: 'contents' },
  template: `<docs-page-frame heading="The Foundation for your Design System" [description]="'The ' + name() + ' example, built from the components.'" />`,
})
export class ExamplesPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();
}
