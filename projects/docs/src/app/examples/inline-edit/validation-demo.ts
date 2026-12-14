import { Component, signal } from '@angular/core';
import { LucideCheck, LucideX } from '@lucide/angular';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  InlineEdit,
  InlineEditCancel,
  InlineEditInput,
  InlineEditPreview,
  InlineEditSubmit,
  type InlineEditValueChange,
} from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'docs-inline-edit-validation-demo',
  imports: [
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
    LucideX,
  ],
  template: `
    <div t0Field [invalid]="taken()" class="max-w-xs">
      <label t0FieldLabel>Workspace name</label>
      <div
        t0InlineEdit
        [(value)]="name"
        (beforeValueChange)="check($event)"
        (editingChange)="taken.set(false)"
        [submitOnBlur]="false"
      >
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput autocomplete="off" />
        <button t0InlineEditSubmit size="icon" aria-label="Save"><svg lucideCheck /></button>
        <button t0InlineEditCancel size="icon" aria-label="Cancel"><svg lucideX /></button>
      </div>
      <p t0FieldDescription>The name admin is taken. Try to save it.</p>
      @if (taken()) {
        <p t0FieldError>Choose a name that nobody uses yet.</p>
      }
    </div>
  `,
})
export class InlineEditValidationDemo {
  protected readonly name = signal('design-team');
  protected readonly taken = signal(false);

  protected check(change: InlineEditValueChange): void {
    const name = change.value.trim();
    if (name && name !== 'admin') return;
    change.cancel();
    this.taken.set(true);
  }
}
