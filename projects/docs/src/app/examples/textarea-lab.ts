import { Component } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-lab',
  imports: [Field, FieldError, FieldLabel, Textarea],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <textarea t0Textarea aria-label="Empty" placeholder="A few words"></textarea>
      <textarea t0Textarea aria-label="Disabled" disabled>Disabled</textarea>
      <div t0Field [invalid]="true">
        <label t0FieldLabel>Invalid</label>
        <textarea t0Textarea>Too short</textarea>
        <p t0FieldError>Write at least 20 characters.</p>
      </div>
    </div>
  `,
})
export class TextareaLab {}
