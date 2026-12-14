import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from '@/components/ui/number-field/number-field';

@Component({
  selector: 'docs-number-field-demo',
  imports: [
    Field,
    FieldLabel,
    NumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputScrubArea,
    NumberInputScrubAreaCursor,
  ],
  template: `
    <div t0Field class="w-full max-w-40">
      <div t0NumberInput [defaultValue]="2" [min]="1" [max]="20">
        <span t0NumberInputScrubArea [pixelsPerStep]="4">
          <label t0FieldLabel>Guests</label>
          <span t0NumberInputScrubAreaCursor></span>
        </span>
        <div t0NumberInputGroup>
          <button t0NumberInputDecrement></button>
          <input t0NumberInputControl />
          <button t0NumberInputIncrement></button>
        </div>
      </div>
    </div>
  `,
})
export class NumberFieldDemo {}
