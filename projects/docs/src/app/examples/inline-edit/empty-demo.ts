import { Component } from '@angular/core';
import { InlineEdit, InlineEditInput, InlineEditPreview } from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'docs-inline-edit-empty-demo',
  imports: [InlineEdit, InlineEditInput, InlineEditPreview],
  template: `
    <div t0InlineEdit placeholder="Add a description" aria-label="Description" class="max-w-xs">
      <button t0InlineEditPreview></button>
      <input t0InlineEditInput autocomplete="off" />
    </div>
  `,
})
export class InlineEditEmptyDemo {}
