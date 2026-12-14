import { Component } from '@angular/core';
import { InlineEdit, InlineEditInput, InlineEditPreview } from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'docs-inline-edit-disabled-demo',
  imports: [InlineEdit, InlineEditInput, InlineEditPreview],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-1">
      <div t0InlineEdit defaultValue="Design" aria-label="Team">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput autocomplete="off" />
      </div>
      <div t0InlineEdit disabled defaultValue="t0-ui" aria-label="Organization">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput />
      </div>
    </div>
  `,
})
export class InlineEditDisabledDemo {}
