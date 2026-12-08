import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-field-demo',
  imports: [Field, FieldDescription, FieldLabel, Textarea],
  template: `
    <div t0Field>
      <label t0FieldLabel>Message</label>
      <p t0FieldDescription>Enter your message below.</p>
      <textarea t0Textarea placeholder="Type your message here."></textarea>
    </div>
  `,
})
export class TextareaFieldDemo {}
