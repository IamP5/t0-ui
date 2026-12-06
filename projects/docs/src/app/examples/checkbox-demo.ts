import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-checkbox-demo',
  imports: [Checkbox, Field, FieldContent, FieldDescription, FieldLabel],
  template: `
    <div t0Field orientation="horizontal" class="max-w-sm">
      <button t0Checkbox defaultChecked></button>
      <div t0FieldContent>
        <label t0FieldLabel>Accept terms and conditions</label>
        <p t0FieldDescription>You agree to our terms of service and privacy policy.</p>
      </div>
    </div>
  `,
})
export class CheckboxDemo {}
