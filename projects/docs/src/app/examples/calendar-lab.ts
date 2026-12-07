import { Component, signal } from '@angular/core';
import { Calendar, CalendarDay } from '@/components/ui/calendar/calendar';
import { Card, CardContent } from '@/components/ui/card/card';

@Component({
  selector: 'docs-calendar-lab',
  imports: [Calendar, CalendarDay, Card, CardContent],
  template: `
    <div class="flex flex-wrap items-start gap-6">
      <div
        t0Calendar
        aria-label="Appointment"
        defaultValue="2026-10-16"
        defaultMonth="2026-10"
        class="rounded-lg border"
      ></div>
      <div
        t0Calendar
        aria-label="Holidays"
        mode="multiple"
        [defaultValue]="['2026-10-07', '2026-10-16', '2026-10-26']"
        defaultMonth="2026-10"
        class="rounded-lg border"
      ></div>
      <div
        t0Calendar
        aria-label="Trip"
        mode="range"
        [months]="2"
        [(value)]="trip"
        defaultMonth="2026-10"
        class="rounded-lg border"
      ></div>
      <div
        t0Calendar
        aria-label="Birthday"
        captionLayout="dropdown"
        defaultMonth="1990-06"
        min="1920-01-01"
        max="2026-10-16"
        class="rounded-lg border"
      ></div>
      <div
        t0Calendar
        aria-label="Booking"
        defaultMonth="2026-10"
        [unavailable]="[{ weekday: [0, 6] }, '2026-10-14']"
        min="2026-10-05"
        max="2026-11-20"
        buttonVariant="outline"
        class="rounded-lg border"
      ></div>
      <div
        t0Calendar
        aria-label="Sprint"
        defaultValue="2026-10-16"
        [weekStartsOn]="1"
        weekdayFormat="narrow"
        monthFormat="short"
        fixedWeeks
        [showOutsideDays]="false"
        deselectable
        class="rounded-lg border"
      ></div>
      <div t0Calendar aria-label="Archive" defaultValue="2026-10-16" disabled class="rounded-lg border"></div>
      <div t0Calendar aria-label="Payday" defaultValue="2026-10-16" readOnly class="rounded-lg border"></div>
      <div
        t0Calendar
        aria-label="Fares"
        defaultValue="2026-10-16"
        defaultMonth="2026-10"
        class="rounded-lg border [--cell-size:--spacing(11)]"
      >
        <ng-template let-cell>
          <td t0CalendarDay #day="t0CalendarDay" [value]="cell.date">
            {{ day.state().label }}
            <span>{{ day.state().outside ? '' : fare(cell.date) }}</span>
          </td>
        </ng-template>
      </div>
      <div t0Card class="w-fit">
        <div t0CardContent>
          <div t0Calendar aria-label="Deadline" defaultValue="2026-10-16" defaultMonth="2026-10"></div>
        </div>
      </div>
    </div>
  `,
})
export class CalendarLab {
  protected readonly trip = signal<string | string[] | null>(['2026-10-12', '2026-10-16']);
  protected readonly fare = (date: string) => `$${Number(date.slice(8)) % 2 ? 100 : 120}`;
}
