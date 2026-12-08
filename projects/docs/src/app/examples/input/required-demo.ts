import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-required-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field>
      <label t0FieldLabel>Required Field <span class="text-destructive">*</span></label>
      <input t0Input placeholder="This field is required" required />
      <p t0FieldDescription>This field must be filled out.</p>
    </div>
  `,
})
export class InputRequiredDemo {}
