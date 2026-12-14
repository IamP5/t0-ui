import { Component, signal } from '@angular/core';
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { FieldLegend, FieldSet } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupText } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-range-field-demo',
  imports: [
    DatePicker,
    DatePickerContent,
    DatePickerInput,
    DatePickerTrigger,
    FieldLegend,
    FieldSet,
    InputGroup,
    InputGroupAddon,
    InputGroupText,
  ],
  template: `
    <fieldset t0FieldSet class="w-full max-w-80">
      <legend t0FieldLegend variant="label">Stay</legend>
      <div t0DatePicker mode="range" [months]="2" [maxDays]="14" [(value)]="stay">
        <ng-template>
          <div t0InputGroup #box>
            <input t0DatePickerInput aria-label="Arrival" />
            <span t0InputGroupText aria-hidden="true" class="pe-2">–</span>
            <input t0DatePickerInput end aria-label="Departure" />
            <div t0InputGroupAddon align="inline-end">
              <button t0DatePickerTrigger></button>
            </div>
          </div>
          <div t0DatePickerContent [anchor]="box"></div>
        </ng-template>
      </div>
    </fieldset>
  `,
})
export class DatePickerRangeFieldDemo {
  protected readonly stay = signal<DatePickerValue>(['2026-10-12', '2026-10-16']);
}
