import { Component, signal } from '@angular/core';
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-range-field-demo',
  imports: [DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger, InputGroup, InputGroupAddon],
  template: `
    <div t0DatePicker mode="range" [months]="2" [maxDays]="14" [(value)]="stay" class="max-w-80">
      <ng-template>
        <div t0InputGroup #box>
          <input t0DatePickerInput aria-label="Arrival" />
          <input t0DatePickerInput end aria-label="Departure" />
          <div t0InputGroupAddon align="inline-end">
            <button t0DatePickerTrigger></button>
          </div>
        </div>
        <div t0DatePickerContent [anchor]="box"></div>
      </ng-template>
    </div>
  `,
})
export class DatePickerRangeFieldDemo {
  protected readonly stay = signal<DatePickerValue>(['2026-10-12', '2026-10-16']);
}
