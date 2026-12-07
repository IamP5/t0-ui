import { Component, input } from '@angular/core';

// Rendered bare, outside the site chrome: an iframe or a screenshot shows one block or example.
@Component({
  selector: 'docs-preview-page',
  host: { class: 'flex min-h-svh flex-col items-center justify-center bg-background p-6' },
  template: `<h1 class="text-sm font-medium text-muted-foreground">{{ name() }}</h1>`,
})
export class PreviewPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();
}
