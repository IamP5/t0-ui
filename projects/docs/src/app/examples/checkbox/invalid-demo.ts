import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-checkbox-invalid-demo',
  imports: [Checkbox, Field, FieldGroup, FieldLabel],
  template: `
    <div t0FieldGroup class="mx-auto w-56">
      <div t0Field orientation="horizontal" [invalid]="true">
        <button t0Checkbox name="terms-checkbox-invalid"></button>
        <label t0FieldLabel>Accept terms and conditions</label>
      </div>
    </div>
  `,
})
export class CheckboxInvalidDemo {}
