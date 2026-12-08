import { Component, signal } from '@angular/core';
import { addDays, isoDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';

const start = isoDate(new Date().getFullYear(), 1, 12)!;

@Component({
  selector: 'docs-calendar-range-demo',
  imports: [Calendar],
  template: `
    <div
      t0Calendar
      aria-label="Date range"
      mode="range"
      [defaultMonth]="month"
      [(value)]="dateRange"
      [months]="2"
      class="rounded-lg border"
    ></div>
  `,
})
export class CalendarRangeDemo {
  protected readonly month = start.slice(0, 7);
  protected readonly dateRange = signal<CalendarValue>([start, addDays(start, 30)]);
}
