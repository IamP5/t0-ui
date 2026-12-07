import { Component } from '@angular/core';
import { ViewOutlet } from '../preview/view';
import { exampleNames } from '../preview/views';

// Every example on one page, one under the other, as shadcn's internal sink stacks them.
@Component({
  selector: 'docs-sink-page',
  imports: [ViewOutlet],
  host: { class: 'flex flex-col gap-12' },
  template: `
    <h1 class="sr-only">Kitchen Sink</h1>
    @for (name of names; track name) {
      <docs-view [name]="name" />
    }
  `,
})
export class SinkPage {
  protected readonly names = exampleNames;
}
