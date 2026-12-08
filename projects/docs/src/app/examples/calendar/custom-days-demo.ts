import { Component, signal } from '@angular/core';
import { addDays, isoDate, weekday } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar, CalendarDay } from '@/components/ui/calendar/calendar';
import { Card, CardContent } from '@/components/ui/card/card';

const start = isoDate(new Date().getFullYear(), 12, 8)!;

@Component({
  selector: 'docs-calendar-custom-days-demo',
  imports: [Calendar, CalendarDay, Card, CardContent],
  template: `
    <div t0Card class="mx-auto w-fit p-0">
      <div t0CardContent class="p-0">
        <div
          t0Calendar
          aria-label="Date range"
          mode="range"
          [defaultMonth]="month"
          [(value)]="range"
          captionLayout="dropdown"
          class="[--cell-size:--spacing(10)] md:[--cell-size:--spacing(12)]"
        >
          <ng-template let-cell>
            <td t0CalendarDay #day="t0CalendarDay" [value]="cell.date">
              {{ day.state().label }}
              @if (!day.state().outside) {
                <span>{{ isWeekend(cell.date) ? '$120' : '$100' }}</span>
              }
            </td>
          </ng-template>
        </div>
      </div>
    </div>
  `,
})
export class CalendarCustomDaysDemo {
  protected readonly month = start.slice(0, 7);
  protected readonly range = signal<CalendarValue>([start, addDays(start, 10)]);

  protected isWeekend(date: string) {
    const day = weekday(date);
    return day === 0 || day === 6;
  }
}
