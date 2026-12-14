import { Component } from '@angular/core';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@/components/ui/number-field/number-field';

@Component({
  selector: 'docs-number-field-formats-demo',
  imports: [
    Field,
    FieldGroup,
    FieldLabel,
    NumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
  ],
  template: `
    <div t0FieldGroup class="w-full max-w-48">
      <div t0Field>
        <label t0FieldLabel>Discount</label>
        <div t0NumberInput [defaultValue]="0.15" [min]="0" [max]="1" [step]="0.05" [format]="percent">
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Weight</label>
        <div t0NumberInput [defaultValue]="2.5" [min]="0" [step]="0.5" [format]="kilograms">
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class NumberFieldFormatsDemo {
  protected readonly percent = { style: 'percent' } as const;
  protected readonly kilograms = { style: 'unit', unit: 'kilogram', minimumFractionDigits: 1 } as const;
}
