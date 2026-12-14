import { Component } from '@angular/core';
import { createNumberInputController } from '@ui-sdk/angular/number-input';
import { Button } from '@/components/ui/button/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { InputGroupAddon } from '@/components/ui/input-group/input-group';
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
  selector: 'docs-number-field-lab',
  imports: [
    Button,
    Field,
    FieldError,
    FieldLabel,
    InputGroupAddon,
    NumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputScrubArea,
    NumberInputScrubAreaCursor,
  ],
  template: `
    <div class="flex w-72 flex-col gap-6">
      <div t0Field>
        <div t0NumberInput [defaultValue]="1" [min]="1" [max]="5">
          <span t0NumberInputScrubArea>
            <label t0FieldLabel>At the minimum</label>
            <span t0NumberInputScrubAreaCursor></span>
          </span>
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
      </div>

      <div t0Field>
        <label t0FieldLabel>Empty</label>
        <div t0NumberInput [min]="0" wheel>
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl placeholder="None" />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
      </div>

      <div t0Field [invalid]="true">
        <div t0NumberInput required [min]="18" [max]="120">
          <span t0NumberInputScrubArea>
            <label t0FieldLabel>Age</label>
            <span t0NumberInputScrubAreaCursor></span>
          </span>
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
        <p t0FieldError>Enter your age.</p>
      </div>

      <div t0Field orientation="horizontal">
        <label t0FieldLabel>Copies</label>
        <div t0NumberInput [defaultValue]="12" class="w-32">
          <div t0NumberInputGroup>
            <button t0NumberInputDecrement></button>
            <input t0NumberInputControl />
            <button t0NumberInputIncrement></button>
          </div>
        </div>
      </div>

      <div t0NumberInput [defaultValue]="1234.5" [step]="0.5" locale="de-DE" [format]="euros">
        <div t0NumberInputGroup>
          <input t0NumberInputControl aria-label="Preis" />
          <button t0NumberInputDecrement aria-label="Weniger"></button>
          <button t0NumberInputIncrement aria-label="Mehr"></button>
        </div>
      </div>

      <div t0NumberInput [defaultValue]="90">
        <div t0NumberInputGroup>
          <div t0InputGroupAddon>
            <span t0NumberInputScrubArea orientation="vertical" aria-hidden="true">R<span t0NumberInputScrubAreaCursor></span></span>
          </div>
          <input t0NumberInputControl aria-label="Rotation" />
          <div t0InputGroupAddon align="inline-end">deg</div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button t0Button variant="outline" size="sm" (action)="zoom.decrement({ large: true })">Zoom out</button>
        <div t0NumberInput [defaultValue]="1" [min]="0.1" [max]="4" [step]="0.1" [format]="percent" [controller]="zoom" class="w-20">
          <div t0NumberInputGroup>
            <input t0NumberInputControl aria-label="Scale" class="text-center" />
          </div>
        </div>
        <button t0Button variant="outline" size="sm" (action)="zoom.increment({ large: true })">Zoom in</button>
      </div>
    </div>
  `,
})
export class NumberFieldLab {
  protected readonly euros = { style: 'currency', currency: 'EUR' } as const;
  protected readonly percent = { style: 'percent' } as const;
  protected readonly zoom = createNumberInputController();
}
