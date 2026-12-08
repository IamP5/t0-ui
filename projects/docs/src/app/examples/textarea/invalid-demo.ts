import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-invalid-demo',
  imports: [Field, FieldDescription, FieldLabel, Textarea],
  template: `
    <div t0Field [invalid]="true">
      <label t0FieldLabel>Message</label>
      <textarea t0Textarea placeholder="Type your message here."></textarea>
      <p t0FieldDescription>Please enter a valid message.</p>
    </div>
  `,
})
export class TextareaInvalidDemo {}
