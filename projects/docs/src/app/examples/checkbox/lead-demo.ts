import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';

// The two "Accept terms and conditions" labels carry a hidden suffix, so an agent can tell their checkboxes apart.
@Component({
  selector: 'docs-checkbox-lead-demo',
  imports: [Checkbox, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle, Label],
  template: `
    <div t0FieldGroup class="max-w-sm">
      <div t0Field orientation="horizontal">
        <button t0Checkbox id="terms-checkbox" name="terms-checkbox"></button>
        <label t0Label for="terms-checkbox">
          Accept terms and conditions<span class="sr-only">, without description</span>
        </label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox name="terms-checkbox-2" defaultChecked></button>
        <div t0FieldContent>
          <label t0FieldLabel>Accept terms and conditions<span class="sr-only">, with description</span></label>
          <p t0FieldDescription>By clicking this checkbox, you agree to the terms.</p>
        </div>
      </div>
      <div t0Field orientation="horizontal" disabled>
        <button t0Checkbox name="toggle-checkbox"></button>
        <label t0FieldLabel>Enable notifications</label>
      </div>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <button t0Checkbox name="toggle-checkbox-2"></button>
          <div t0FieldContent>
            <div t0FieldTitle>Enable notifications</div>
            <p t0FieldDescription>You can enable or disable notifications at any time.</p>
          </div>
        </div>
      </label>
    </div>
  `,
})
export class CheckboxLeadDemo {}
