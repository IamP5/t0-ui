import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { formatDate } from '@ui-sdk/core/date';
import {
  DatePicker,
  DatePickerContent,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { Field, FieldControl, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-date-picker-button-demo',
  imports: [DatePicker, DatePickerContent, DatePickerTrigger, Field, FieldControl, FieldLabel, LucideChevronDown],
  template: `
    <div t0Field class="max-w-64">
      <label t0FieldLabel>Start date</label>
      <div t0DatePicker [(value)]="date">
        <ng-template>
          <button t0DatePickerTrigger t0FieldControl variant="outline">
            {{ label() }}
            <svg lucideChevronDown data-icon="inline-end" />
          </button>
          <div t0DatePickerContent></div>
        </ng-template>
      </div>
    </div>
  `,
})
export class DatePickerButtonDemo {
  protected readonly date = signal<DatePickerValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, 'en-US', { dateStyle: 'long' }) : 'Choose date';
  });
}
