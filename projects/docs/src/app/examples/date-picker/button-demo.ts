import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { formatDate } from '@ui-sdk/core/date';
import {
  DatePicker,
  DatePickerContent,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';

@Component({
  selector: 'docs-date-picker-button-demo',
  imports: [DatePicker, DatePickerContent, DatePickerTrigger, LucideChevronDown],
  template: `
    <div t0DatePicker [(value)]="date" class="max-w-64">
      <ng-template>
        <button t0DatePickerTrigger variant="outline">
          {{ label() }}
          <svg lucideChevronDown data-icon="inline-end" />
        </button>
        <div t0DatePickerContent></div>
      </ng-template>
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
