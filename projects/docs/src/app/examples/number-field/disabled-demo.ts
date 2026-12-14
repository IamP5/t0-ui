import { Component } from '@angular/core';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@/components/ui/number-field/number-field';

@Component({
  selector: 'docs-number-field-disabled-demo',
  imports: [
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    NumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
  ],
  template: `
    <div t0FieldGroup class="w-full max-w-64">
      <div t0Field>
        <label t0FieldLabel>Tickets</label>
        <div t0NumberInput [defaultValue]="3" disabled>
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
        <p t0FieldDescription>Sold out. You cannot change the number.</p>
      </div>
      <div t0Field>
        <label t0FieldLabel>Seats</label>
        <div t0NumberInput [defaultValue]="5" readOnly>
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
        <p t0FieldDescription>Set by your plan.</p>
      </div>
    </div>
  `,
})
export class NumberFieldDisabledDemo {}
