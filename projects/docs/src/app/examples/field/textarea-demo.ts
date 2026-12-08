import { Component } from '@angular/core';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-field-textarea-demo',
  imports: [Field, FieldDescription, FieldGroup, FieldLabel, FieldSet, Textarea],
  template: `
    <fieldset t0FieldSet class="w-full max-w-xs">
      <div t0FieldGroup>
        <div t0Field>
          <label t0FieldLabel>Feedback</label>
          <textarea t0Textarea placeholder="Your feedback helps us improve..." rows="4"></textarea>
          <p t0FieldDescription>Share your thoughts about our service.</p>
        </div>
      </div>
    </fieldset>
  `,
})
export class FieldTextareaDemo {}
