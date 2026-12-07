import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 'docs-checkbox-demo',
  imports: [Checkbox, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, Label],
  template: `
    <div t0FieldGroup class="max-w-sm">
      <div t0Field orientation="horizontal">
        <button t0Checkbox id="terms-checkbox" name="terms-checkbox"></button>
        <label t0Label for="terms-checkbox">Accept terms and conditions</label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox name="terms-checkbox-2" defaultChecked></button>
        <div t0FieldContent>
          <label t0FieldLabel>Accept terms and conditions</label>
          <p t0FieldDescription>By clicking this checkbox, you agree to the terms.</p>
        </div>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox name="toggle-checkbox" disabled></button>
        <label t0FieldLabel>Enable notifications</label>
      </div>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <button t0Checkbox name="toggle-checkbox-2"></button>
          <div t0FieldContent>
            <div class="text-sm leading-snug font-medium">Enable notifications</div>
            <p t0FieldDescription>You can enable or disable notifications at any time.</p>
          </div>
        </div>
      </label>
    </div>
  `,
})
export class CheckboxDemo {}
