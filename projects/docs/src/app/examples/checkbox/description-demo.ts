import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-checkbox-description-demo',
  imports: [Checkbox, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel],
  template: `
    <div t0FieldGroup class="mx-auto w-72">
      <div t0Field orientation="horizontal">
        <button t0Checkbox name="terms-checkbox-desc" defaultChecked></button>
        <div t0FieldContent>
          <label t0FieldLabel>Accept terms and conditions</label>
          <p t0FieldDescription>By clicking this checkbox, you agree to the terms and conditions.</p>
        </div>
      </div>
    </div>
  `,
})
export class CheckboxDescriptionDemo {}
