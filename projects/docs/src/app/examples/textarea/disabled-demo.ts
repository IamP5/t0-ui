import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-disabled-demo',
  imports: [Field, FieldLabel, Textarea],
  template: `
    <div t0Field disabled>
      <label t0FieldLabel>Message</label>
      <textarea t0Textarea placeholder="Type your message here."></textarea>
    </div>
  `,
})
export class TextareaDisabledDemo {}
