import { Component, signal } from '@angular/core';
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-limits-demo',
  imports: [
    DatePicker,
    DatePickerContent,
    DatePickerInput,
    DatePickerTrigger,
    Field,
    FieldDescription,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <div t0Field class="w-full max-w-64">
      <label t0FieldLabel>Delivery day</label>
      <div
        t0DatePicker
        [(value)]="date"
        min="2026-10-05"
        max="2027-03-31"
        [unavailable]="[{ weekday: [0, 6] }]"
      >
        <ng-template>
          <div t0InputGroup>
            <input t0DatePickerInput />
            <div t0InputGroupAddon align="inline-end">
              <button t0DatePickerTrigger></button>
            </div>
          </div>
          <div t0DatePickerContent captionLayout="dropdown"></div>
        </ng-template>
      </div>
      <p t0FieldDescription>Monday to Friday, until the end of March.</p>
    </div>
  `,
})
export class DatePickerLimitsDemo {
  protected readonly date = signal<DatePickerValue>('2026-10-16');
}
