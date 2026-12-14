import { Component } from '@angular/core';
import { LucideCheck, LucidePencil, LucideX } from '@lucide/angular';
import {
  InlineEdit,
  InlineEditCancel,
  InlineEditInput,
  InlineEditPreview,
  InlineEditSubmit,
} from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'docs-inline-edit-demo',
  imports: [
    InlineEdit,
    InlineEditCancel,
    InlineEditInput,
    InlineEditPreview,
    InlineEditSubmit,
    LucideCheck,
    LucidePencil,
    LucideX,
  ],
  template: `
    <div t0InlineEdit defaultValue="Website redesign" aria-label="Project name" class="max-w-xs">
      <button t0InlineEditPreview><svg lucidePencil class="text-muted-foreground" /></button>
      <input t0InlineEditInput autocomplete="off" />
      <button t0InlineEditSubmit size="icon" aria-label="Save"><svg lucideCheck /></button>
      <button t0InlineEditCancel size="icon" aria-label="Cancel"><svg lucideX /></button>
    </div>
  `,
})
export class InlineEditDemo {}
