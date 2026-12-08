import { Component, computed, signal } from '@angular/core';
import { formatDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Field, FieldControl, FieldLabel } from '@/components/ui/field/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-date-picker-basic-demo',
  imports: [Calendar, Field, FieldControl, FieldLabel, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <div t0Field class="mx-auto w-44">
      <label t0FieldLabel>Date</label>
      <ng-container t0Popover>
        <button t0PopoverTrigger t0FieldControl variant="outline" class="justify-start font-normal">
          @if (label(); as label) {
            {{ label }}
          } @else {
            <span>Pick a date</span>
          }
        </button>
        <div t0PopoverContent align="start" class="w-auto p-0">
          <ng-container *t0PopupLazy>
            <div t0Calendar aria-label="Date" mode="single" [(value)]="date"></div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class DatePickerBasicDemo {
  protected readonly date = signal<CalendarValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, 'en-US', { dateStyle: 'long' }) : '';
  });
}
