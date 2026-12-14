import { Component, signal } from '@angular/core';
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-demo',
  imports: [
    DatePicker,
    DatePickerClear,
    DatePickerContent,
    DatePickerHint,
    DatePickerInput,
    DatePickerTrigger,
    Field,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <div t0Field class="w-full max-w-64">
      <label t0FieldLabel>Due date</label>
      <div t0DatePicker [(value)]="date">
        <ng-template>
          <div t0InputGroup>
            <input t0DatePickerInput />
            <div t0InputGroupAddon align="inline-end">
              <button t0DatePickerClear></button>
              <button t0DatePickerTrigger></button>
            </div>
          </div>
          <span t0DatePickerHint></span>
          <div t0DatePickerContent></div>
        </ng-template>
      </div>
    </div>
  `,
})
export class DatePickerFieldDemo {
  protected readonly date = signal<DatePickerValue>('2026-10-16');
}
