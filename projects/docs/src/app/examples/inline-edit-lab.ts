import { Component, signal } from '@angular/core';
import { LucideCheck, LucidePencil, LucideX } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  InlineEdit,
  InlineEditCancel,
  InlineEditInput,
  InlineEditPreview,
  InlineEditSubmit,
} from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'docs-inline-edit-lab',
  imports: [
    Button,
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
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
    <div class="flex w-full max-w-sm flex-col items-start gap-6">
      <div t0InlineEdit defaultValue="Idle with buttons" aria-label="Task">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput autocomplete="off" />
        <button t0InlineEditSubmit size="icon" aria-label="Save task"><svg lucideCheck /></button>
        <button t0InlineEditCancel size="icon" aria-label="Cancel task"><svg lucideX /></button>
      </div>

      <div t0InlineEdit defaultValue="Open with buttons" defaultEditing aria-label="Milestone">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput autocomplete="off" />
        <button t0InlineEditSubmit variant="default" aria-label="Save milestone">Save</button>
        <button t0InlineEditCancel variant="outline" aria-label="Cancel milestone">Cancel</button>
      </div>

      <div t0InlineEdit placeholder="Nothing here yet" aria-label="Note">
        <button t0InlineEditPreview><svg lucidePencil /></button>
        <input t0InlineEditInput autocomplete="off" />
      </div>

      <div t0InlineEdit defaultValue="A name that is a lot longer than the room there is for it" aria-label="Long name" class="max-w-48">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput autocomplete="off" />
      </div>

      <div t0InlineEdit disabled defaultValue="Nobody can edit this" aria-label="Locked">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput />
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Domain in an invalid field</label>
        <div t0InlineEdit defaultValue="not a domain" defaultEditing>
          <button t0InlineEditPreview></button>
          <input t0InlineEditInput autocomplete="off" name="domain" />
        </div>
        <p t0FieldDescription>Without https.</p>
        <p t0FieldError>Enter a domain.</p>
      </div>

      <div class="flex w-full items-center gap-2">
        <div t0InlineEdit #city="t0InlineEdit" [(value)]="place" [(editing)]="editing" aria-label="City">
          <button t0InlineEditPreview></button>
          <input t0InlineEditInput autocomplete="off" />
        </div>
        <button t0Button variant="outline" (action)="city.edit()">Change place</button>
      </div>
      <p class="text-sm text-muted-foreground">Place: {{ place() }}. {{ editing() ? 'You are editing it.' : '' }}</p>
    </div>
  `,
})
export class InlineEditLab {
  protected readonly place = signal('Lisbon');
  protected readonly editing = signal(false);
}
