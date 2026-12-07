import { Component } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-lab',
  imports: [Field, FieldError, FieldLabel, Textarea],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <textarea t0Textarea aria-label="Empty" placeholder="A few words"></textarea>
      <textarea t0Textarea aria-label="Filled" defaultValue="Ada Lovelace wrote the first program."></textarea>
      <textarea t0Textarea aria-label="Disabled" defaultValue="Disabled" disabled></textarea>
      <textarea t0Textarea aria-label="Read only" defaultValue="Read only" readOnly></textarea>
      <textarea t0Textarea aria-label="Required" placeholder="Required" required></textarea>
      <textarea
        t0Textarea
        aria-label="Auto resize"
        autoResize
        class="max-h-40"
        placeholder="Grows with its text, then scrolls"
      ></textarea>
      <div t0Field [invalid]="true">
        <label t0FieldLabel>Invalid</label>
        <textarea t0Textarea defaultValue="Too short"></textarea>
        <p t0FieldError>Write at least 20 characters.</p>
      </div>
    </div>
  `,
})
export class TextareaLab {}
