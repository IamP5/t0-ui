import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InputGroupText } from '@/components/ui/input-group/input-group';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@/components/ui/number-field/number-field';

@Component({
  selector: 'docs-number-field-buttons-end-demo',
  imports: [
    Field,
    FieldLabel,
    InputGroupText,
    NumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
  ],
  template: `
    <div t0Field class="w-full max-w-48">
      <label t0FieldLabel>Delay</label>
      <div t0NumberInput [defaultValue]="250" [min]="0" [step]="50">
        <div t0NumberInputGroup>
          <input t0NumberInputControl />
          <span t0InputGroupText class="pe-1">ms</span>
          <button t0NumberInputDecrement></button>
          <button t0NumberInputIncrement></button>
        </div>
      </div>
    </div>
  `,
})
export class NumberFieldButtonsEndDemo {}
