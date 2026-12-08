import { Component } from '@angular/core';
import { LucideLoader } from '@lucide/angular';

// What the Spinner draws once it extends LucideLoader in place of LucideLoaderCircle.
@Component({
  selector: 'docs-spinner-custom-demo',
  imports: [LucideLoader],
  template: `
    <div class="flex items-center gap-4">
      <svg lucideLoader data-slot="spinner" role="status" aria-label="Loading" class="size-4 animate-spin" />
    </div>
  `,
})
export class SpinnerCustomDemo {}
