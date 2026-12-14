import { Component } from '@angular/core';
import { InputGroupAddon } from '@/components/ui/input-group/input-group';
import {
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from '@/components/ui/number-field/number-field';

@Component({
  selector: 'docs-number-field-scrub-demo',
  imports: [
    InputGroupAddon,
    NumberInput,
    NumberInputControl,
    NumberInputGroup,
    NumberInputScrubArea,
    NumberInputScrubAreaCursor,
  ],
  template: `
    <div role="group" aria-label="Size and place" class="grid w-full max-w-64 grid-cols-2 gap-2">
      @for (side of sides; track side.letter) {
        <div t0NumberInput [defaultValue]="side.value" [min]="0">
          <div t0NumberInputGroup>
            <div t0InputGroupAddon>
              <span t0NumberInputScrubArea aria-hidden="true">
                {{ side.letter }}
                <span t0NumberInputScrubAreaCursor></span>
              </span>
            </div>
            <input t0NumberInputControl [attr.aria-label]="side.name" />
          </div>
        </div>
      }
    </div>
  `,
})
export class NumberFieldScrubDemo {
  protected readonly sides = [
    { letter: 'X', name: 'Horizontal place', value: 24 },
    { letter: 'Y', name: 'Vertical place', value: 40 },
    { letter: 'W', name: 'Width', value: 320 },
    { letter: 'H', name: 'Height', value: 180 },
  ];
}
