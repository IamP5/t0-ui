import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-checkbox-disabled-demo',
  imports: [Checkbox, Field, FieldGroup, FieldLabel],
  template: `
    <div t0FieldGroup class="mx-auto w-56">
      <div t0Field orientation="horizontal" disabled>
        <button t0Checkbox name="toggle-checkbox-disabled"></button>
        <label t0FieldLabel>Enable notifications</label>
      </div>
    </div>
  `,
})
export class CheckboxDisabledDemo {}
