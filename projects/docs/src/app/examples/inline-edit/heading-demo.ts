import { Component } from '@angular/core';
import { LucidePencil } from '@lucide/angular';
import { InlineEdit, InlineEditInput, InlineEditPreview } from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'docs-inline-edit-heading-demo',
  imports: [InlineEdit, InlineEditInput, InlineEditPreview, LucidePencil],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-1">
      <h2>
        <span t0InlineEdit defaultValue="Quarterly report" aria-label="Title">
          <button t0InlineEditPreview class="h-12 text-2xl font-semibold">
            <svg lucidePencil class="text-muted-foreground" />
          </button>
          <input t0InlineEditInput autocomplete="off" class="h-12 text-2xl font-semibold" />
        </span>
      </h2>
    </div>
  `,
})
export class InlineEditHeadingDemo {}
