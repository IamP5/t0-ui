import { Component, input } from '@angular/core';
import { ViewOutlet } from './view';

// Rendered bare, outside the site chrome: an iframe or a screenshot shows one block or example.
@Component({
  selector: 'docs-preview-page',
  imports: [ViewOutlet],
  host: { class: 'relative block min-h-svh bg-background' },
  template: `<docs-view [name]="name()" />`,
})
export class PreviewPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();
}
