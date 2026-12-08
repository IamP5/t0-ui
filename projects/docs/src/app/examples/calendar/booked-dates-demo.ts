import { Component, signal } from '@angular/core';
import { addDays, isoDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Card, CardContent } from '@/components/ui/card/card';

const year = new Date().getFullYear();

@Component({
  selector: 'docs-calendar-booked-dates-demo',
  imports: [Calendar, Card, CardContent],
  template: `
    <div t0Card class="mx-auto w-fit p-0">
      <div t0CardContent class="p-0">
        <div
          t0Calendar
          aria-label="Date"
          mode="single"
          [defaultMonth]="month"
          [(value)]="date"
          [unavailable]="bookedDates"
        ></div>
      </div>
    </div>
  `,
})
export class CalendarBookedDatesDemo {
  protected readonly month = isoDate(year, 1, 1)!.slice(0, 7);
  protected readonly date = signal<CalendarValue>(isoDate(year, 1, 6)!);
  protected readonly bookedDates = Array.from({ length: 15 }, (_, i) => addDays(isoDate(year, 1, 12)!, i));
}
