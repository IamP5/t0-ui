import { Component, signal } from '@angular/core';
import { addDays, addMonths, todayDate } from '@ui-sdk/core/date';
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-presets-demo',
  imports: [
    DatePicker,
    DatePickerClear,
    DatePickerContent,
    DatePickerInput,
    DatePickerPreset,
    DatePickerTrigger,
    Field,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <div t0Field class="w-full max-w-64">
      <label t0FieldLabel>Remind me</label>
      <div t0DatePicker [(value)]="date">
        <ng-template>
          <div t0InputGroup>
            <input t0DatePickerInput />
            <div t0InputGroupAddon align="inline-end">
              <button t0DatePickerClear></button>
              <button t0DatePickerTrigger></button>
            </div>
          </div>
          <div t0DatePickerContent>
            @for (preset of presets; track preset.label) {
              <button t0DatePickerPreset [value]="preset.value">{{ preset.label }}</button>
            }
          </div>
        </ng-template>
      </div>
    </div>
  `,
})
export class DatePickerPresetsDemo {
  readonly #today = todayDate();

  protected readonly presets = [
    { label: 'Today', value: this.#today },
    { label: 'Tomorrow', value: addDays(this.#today, 1) },
    { label: 'In a week', value: addDays(this.#today, 7) },
    { label: 'In a month', value: addMonths(this.#today, 1) },
  ];
  protected readonly date = signal<DatePickerValue>(addDays(this.#today, 1));
}
