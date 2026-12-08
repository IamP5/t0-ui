import { Component, signal } from '@angular/core';
import { addDays, isoDate, toISODate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Button } from '@/components/ui/button/button';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';

@Component({
  selector: 'docs-calendar-presets-demo',
  imports: [Button, Calendar, Card, CardContent, CardFooter],
  template: `
    <div t0Card size="sm" class="mx-auto w-fit max-w-[300px]">
      <div t0CardContent>
        <div
          t0Calendar
          aria-label="Date"
          mode="single"
          [(value)]="date"
          [(month)]="currentMonth"
          fixedWeeks
          class="p-0 [--cell-size:--spacing(9.5)]"
        ></div>
      </div>
      <div t0CardFooter class="flex flex-wrap gap-2 border-t">
        @for (preset of presets; track preset.value) {
          <button t0Button variant="outline" size="sm" class="flex-1" (click)="choose(preset.value)">
            {{ preset.label }}
          </button>
        }
      </div>
    </div>
  `,
})
export class CalendarPresetsDemo {
  protected readonly presets = [
    { label: 'Today', value: 0 },
    { label: 'Tomorrow', value: 1 },
    { label: 'In 3 days', value: 3 },
    { label: 'In a week', value: 7 },
    { label: 'In 2 weeks', value: 14 },
  ];

  protected readonly date = signal<CalendarValue>(isoDate(new Date().getFullYear(), 2, 12)!);
  protected readonly currentMonth = signal(toISODate(new Date())!.slice(0, 7));

  protected choose(days: number) {
    const date = addDays(toISODate(new Date())!, days);
    this.date.set(date);
    this.currentMonth.set(date.slice(0, 7));
  }
}
