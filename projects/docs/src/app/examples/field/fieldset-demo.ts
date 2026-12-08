import { Component } from '@angular/core';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-field-fieldset-demo',
  imports: [Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, Input],
  template: `
    <fieldset t0FieldSet class="w-full max-w-sm">
      <legend t0FieldLegend>Address Information</legend>
      <p t0FieldDescription>We need your address to deliver your order.</p>
      <div t0FieldGroup>
        <div t0Field>
          <label t0FieldLabel>Street Address</label>
          <input t0Input type="text" placeholder="123 Main St" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div t0Field>
            <label t0FieldLabel>City</label>
            <input t0Input type="text" placeholder="New York" />
          </div>
          <div t0Field>
            <label t0FieldLabel>Postal Code</label>
            <input t0Input type="text" placeholder="90502" />
          </div>
        </div>
      </div>
    </fieldset>
  `,
})
export class FieldFieldsetDemo {}
